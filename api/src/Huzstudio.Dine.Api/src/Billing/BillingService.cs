using System.Globalization;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace Huzstudio.Dine;

public sealed class BillingService(DineDbContext db, PolarClient polar, PolarOptions options, DineOptions dine, IDataProtectionProvider protection, IHttpClientFactory clients, IConfiguration configuration)
{
    private async Task<WorkspaceRow> Workspace(Guid organization, CancellationToken ct, bool locked = false)
    {
        if (!locked)
        {
            return await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(row => row.OrganizationId == organization, ct) ?? throw JsonData.Missing();
        }
        var row = await db.Workspaces.FromSqlInterpolated($"SELECT * FROM \"Workspaces\" WHERE \"OrganizationId\" = {organization} FOR UPDATE").SingleOrDefaultAsync(ct) ?? throw JsonData.Missing();
        // A second transaction in this request must not reuse EF's older tracked values.
        await db.Entry(row).ReloadAsync(ct);
        return row;
    }
    private static void NoPendingUpgrade(JsonObject settings)
    {
        WorkspaceData.RequireNoAdminBillingCommand(settings);
        if (settings["billing_upgrade_attempt"] is JsonObject attempt && PolarData.Text(attempt, "status") == "reserved")
        {
            throw new DineFault(409, "dine.upgrade_pending");
        }
    }
    private static JsonObject Settings(WorkspaceRow row) => JsonData.Object(row.Settings);
    private async Task Save(WorkspaceRow row, JsonObject settings, string action, CancellationToken ct)
    {
        row.Settings = settings.ToJsonString();
        row.Version = Guid.NewGuid();
        db.Events.Add(new()
        {
            OrganizationId = row.OrganizationId,
            Operation = "billing",
            Code = action
        });
        await db.SaveChangesAsync(ct);
    }
    private async Task<JsonObject?> OwnedSubscription(WorkspaceRow row, CancellationToken ct)
    {
        if (Settings(row)["dine_subscription"] is not JsonObject subscription || PolarData.Text(subscription, "polar_subscription_id").Length == 0)
        {
            return null;
        }
        var current = await polar.Subscription(PolarData.Text(subscription, "polar_subscription_id"), ct);
        BillingProjection.Owns(current, row.OrganizationId, PolarData.Text(subscription, "polar_customer_id"));
        if (PolarData.Text(current, "id") != PolarData.Text(subscription, "polar_subscription_id"))
        {
            throw JsonData.Missing();
        }
        if (!options.IsProduct(PolarData.Text(current, "product_id")))
        {
            throw JsonData.Missing();
        }
        return current;
    }
    private string ReturnUrl => dine.PublicOrigin + "/dashboard/membership";
    private static string HostedUrl(string value, PolarOptions options)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.Scheme != "https" || uri.UserInfo.Length > 0 || uri.Port != 443 || uri.GetLeftPart(UriPartial.Authority) != options.PortalOrigin)
        {
            throw PolarClient.Unavailable();
        }
        return uri.AbsoluteUri;
    }
    public async Task<JsonObject> PricesAsync(CancellationToken ct)
    {
        var monthly = await Price("monthly", ct);
        var annual = await Price("annual", ct);
        return new()
        {
            ["monthly"] = monthly,
            ["annual"] = annual
        };
    }
    private async Task<JsonObject> Price(string period, CancellationToken ct) => BillingProjection.Price(await polar.SendAsync(HttpMethod.Get, "/v1/products/" + options.Product(period), null, ct), period);
    public async Task<JsonObject> CheckoutAsync(Guid organization, string period, CancellationToken ct)
    {
        options.RequireSales();
        _ = options.Product(period);
        _ = await PricesAsync(ct);
        string attempt;
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            var row = await Workspace(organization, ct, true);
            var settings = Settings(row);
            WorkspaceData.RequireNoAdminBillingCommand(settings);
            if (WorkspaceData.Paid(settings))
            {
                throw new DineFault(409, "dine.subscription_exists");
            }
            var existing = await OwnedSubscription(row, ct);
            if (existing is not null && PolarData.Text(existing, "status") is not ("canceled" or "unpaid"))
            {
                throw new DineFault(409, "dine.subscription_exists");
            }
            string pending = PolarData.Text(settings, "billing_checkout_id");
            if (pending.Length > 0)
            {
                var checkout = await polar.Checkout(pending, ct);
                if (PolarData.Text(checkout, "external_customer_id") != organization.ToString())
                {
                    throw JsonData.Missing();
                }
                string status = PolarData.Text(checkout, "status");
                if (status == "open" && JsonData.Stamp(checkout, "expires_at") > DateTimeOffset.UtcNow)
                {
                    var updated = await polar.SendAsync(HttpMethod.Patch, "/v1/checkouts/" + PolarClient.Id(pending), new()
                    {
                        ["product_id"] = options.Product(period),
                        ["embed_origin"] = dine.PublicOrigin,
                        ["require_billing_address"] = true,
                        ["allow_discount_codes"] = true,
                        ["success_url"] = ReturnUrl + "?checkout=returned",
                        ["return_url"] = ReturnUrl
                    }, ct);
                    return new()
                    {
                        ["url"] = HostedUrl(PolarData.Text(updated, "url"), options)
                    };
                }
                if (status == "confirmed" || status == "succeeded" && (existing is null || PolarData.Text(existing, "checkout_id") != pending))
                {
                    throw new DineFault(409, "dine.checkout_pending");
                }
            }
            if (PolarData.Text(settings, "billing_checkout_attempt").Length > 0 && pending.Length == 0)
            {
                throw new DineFault(409, "dine.checkout_pending");
            }
            attempt = Guid.NewGuid().ToString();
            settings["billing_checkout_attempt"] = attempt;
            settings.Remove("billing_checkout_id");
            await Save(row, settings, "checkout_reserved", ct);
            await transaction.CommitAsync(ct);
        }
        // Reservation is committed BEFORE the non-idempotent provider request. A lost
        // response leaves an explicit unknown intent instead of creating a second checkout.
        var created = await polar.SendAsync(HttpMethod.Post, "/v1/checkouts/", new()
        {
            ["products"] = new JsonArray(options.Product(period), options.Product(period == "monthly" ? "annual" : "monthly")),
            ["external_customer_id"] = organization.ToString(),
            ["allow_trial"] = false,
            ["embed_origin"] = dine.PublicOrigin,
            ["require_billing_address"] = true,
            ["allow_discount_codes"] = true,
            ["success_url"] = ReturnUrl + "?checkout=returned",
            ["return_url"] = ReturnUrl,
            ["metadata"] = new JsonObject { ["dine_organization_id"] = organization.ToString(), ["dine_checkout_attempt"] = attempt }
        }, ct);
        if (PolarData.Text(created, "external_customer_id") != organization.ToString())
        {
            throw PolarClient.Unavailable();
        }
        string id = PolarClient.Id(PolarData.Text(created, "id"));
        string url = HostedUrl(PolarData.Text(created, "url"), options);
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            var row = await Workspace(organization, ct, true);
            var settings = Settings(row);
            if (PolarData.Text(settings, "billing_checkout_attempt") != attempt)
            {
                throw JsonData.Conflict();
            }
            settings["billing_checkout_id"] = id;
            await Save(row, settings, "checkout_created", ct);
            await transaction.CommitAsync(ct);
        }
        return new()
        {
            ["url"] = url
        };
    }
    private async Task<BillingCustomerContext?> Customer(Guid organization, CancellationToken ct)
    {
        var subscription = await OwnedSubscription(await Workspace(organization, ct), ct);
        if (subscription is null)
        {
            return null;
        }
        var session = await polar.SendAsync(HttpMethod.Post, "/v1/customer-sessions/", new()
        {
            ["external_customer_id"] = organization.ToString()
        }, ct);
        if (PolarData.Text(session, "customer_id") != PolarData.Text(subscription, "customer_id") || PolarData.Text(JsonData.Obj(session["customer"]), "external_id") != organization.ToString())
        {
            throw JsonData.Missing();
        }
        string token = PolarData.Text(session, "token");
        if (token.Length is < 1 or > 8192)
        {
            throw PolarClient.Unavailable();
        }
        return new(subscription, session, token);
    }
    public async Task<JsonObject> OverviewAsync(Guid organization, int page, CancellationToken ct)
    {
        if (page is < 1 or > 99999)
        {
            throw JsonData.Invalid();
        }
        var context = await Customer(organization, ct);
        if (context is null)
        {
            return BillingProjection.Empty(page);
        }
        var orders = await polar.SendAsync(HttpMethod.Get, "/v1/customer-portal/orders/?page=" + page.ToString(CultureInfo.InvariantCulture) + "&limit=10&sorting=-created_at&product_id=" + options.Product("monthly") + "&product_id=" + options.Product("annual"), null, ct, context.Token);
        var customer = await polar.SendAsync(HttpMethod.Get, "/v1/customer-portal/customers/me", null, ct, context.Token);
        var methods = await polar.SendAsync(HttpMethod.Get, "/v1/customer-portal/customers/me/payment-methods?limit=100", null, ct, context.Token);
        return BillingProjection.Overview(context.Subscription, customer, methods, orders, context.Session, options, page);
    }
    public async Task<JsonObject> PortalAsync(Guid organization, bool cardOnly, string locale, CancellationToken ct)
    {
        var context = await Customer(organization, ct) ?? throw JsonData.Missing();
        if (cardOnly)
        {
            if (locale is not ("tr" or "en"))
            {
                throw JsonData.Invalid();
            }
            return new()
            {
                ["url"] = options.PortalOrigin + "/embed/payment-method?session_token=" + Uri.EscapeDataString(context.Token) + "&mode=modal&set_default=true&locale=" + locale + "&embed_return_url=" + Uri.EscapeDataString(dine.PublicOrigin + "/dashboard/settings/billing")
            };
        }
        return new()
        {
            ["url"] = HostedUrl(PolarData.Text(context.Session, "customer_portal_url"), options)
        };
    }
    private async Task<JsonObject> Annual(JsonObject subscription, CancellationToken ct)
    {
        if (PolarData.Text(subscription, "status") != "active" || PolarData.Text(subscription, "product_id") != options.Product("monthly") || JsonData.Bool(subscription, "cancel_at_period_end") || subscription["pending_update"] is not null)
        {
            throw new DineFault(409, "dine.upgrade_not_available");
        }
        var price = await Price("annual", ct);
        price["next_billed_at"] = PolarData.Text(subscription, "current_period_end");
        return price;
    }
    public async Task<JsonObject> PreviewUpgradeAsync(Guid organization, CancellationToken ct)
    {
        options.RequireSales();
        var subscription = await OwnedSubscription(await Workspace(organization, ct), ct) ?? throw JsonData.Missing();
        NoPendingUpgrade(Settings(await Workspace(organization, ct)));
        var price = await Annual(subscription, ct);
        var quote = new BillingQuote(PolarData.Text(subscription, "id"), PolarData.Text(subscription, "modified_at", PolarData.Text(subscription, "created_at")), PolarData.Text(price, "next_billed_at"), JsonData.Int(price, "amount").ToString(CultureInfo.InvariantCulture), PolarData.Text(price, "currency"));
        string token = protection.CreateProtector("Huzstudio.Dine.Polar.Upgrade.v1", organization.ToString()).ToTimeLimitedDataProtector().Protect(JsonSerializer.Serialize(quote), TimeSpan.FromMinutes(10));
        price["amount"] = quote.Amount;
        price["token"] = token;
        return price;
    }
    public async Task<JsonObject> ConfirmUpgradeAsync(Guid organization, string token, CancellationToken ct)
    {
        options.RequireSales();
        if (token.Length is < 1 or > 8192)
        {
            throw JsonData.Invalid();
        }
        BillingQuote quote;
        try
        {
            quote = JsonSerializer.Deserialize<BillingQuote>(protection.CreateProtector("Huzstudio.Dine.Polar.Upgrade.v1", organization.ToString()).ToTimeLimitedDataProtector().Unprotect(token)) ?? throw JsonData.Invalid();
        }
        catch (Exception error) when (error is CryptographicException or JsonException) { throw new DineFault(409, "dine.upgrade_quote_expired"); }
        string quoteHash = Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(token)));
        string customer;
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            var row = await Workspace(organization, ct, true);
            var settings = Settings(row);
            if (settings["billing_upgrade_attempt"] is JsonObject used && PolarData.Text(used, "quote_hash") == quoteHash)
            {
                throw new DineFault(409, "dine.upgrade_quote_used");
            }
            NoPendingUpgrade(settings);
            var subscription = await OwnedSubscription(row, ct) ?? throw JsonData.Missing();
            var price = await Annual(subscription, ct);
            if (quote.SubscriptionId != PolarData.Text(subscription, "id") || quote.UpdatedAt != PolarData.Text(subscription, "modified_at", PolarData.Text(subscription, "created_at")) || quote.NextBilledAt != PolarData.Text(price, "next_billed_at") || quote.Amount != JsonData.Int(price, "amount").ToString(CultureInfo.InvariantCulture) || quote.Currency != PolarData.Text(price, "currency"))
            {
                throw new DineFault(409, "dine.upgrade_quote_changed");
            }
            customer = PolarData.Text(subscription, "customer_id");
            settings["billing_upgrade_attempt"] = new JsonObject { ["quote_hash"] = quoteHash, ["subscription_id"] = quote.SubscriptionId, ["source_stamp"] = quote.UpdatedAt, ["status"] = "reserved" };
            await Save(row, settings, "annual_reserved", ct);
            await transaction.CommitAsync(ct);
        }
        var updated = await polar.SendAsync(HttpMethod.Patch, "/v1/subscriptions/" + PolarClient.Id(quote.SubscriptionId), new()
        {
            ["product_id"] = options.Product("annual"),
            ["proration_behavior"] = "next_period"
        }, ct);
        BillingProjection.Owns(updated, organization, customer);
        if (PolarData.Text(updated, "id") != quote.SubscriptionId || !options.IsProduct(PolarData.Text(updated, "product_id")))
        {
            throw PolarClient.Unavailable();
        }
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            var row = await Workspace(organization, ct, true);
            var settings = Settings(row);
            var attempt = settings["billing_upgrade_attempt"] as JsonObject;
            if (attempt is null || PolarData.Text(attempt, "quote_hash") != quoteHash)
            {
                throw JsonData.Conflict();
            }
            attempt["status"] = "completed";
            var snapshot = BillingProjection.Snapshot(updated, options);
            var previous = settings["dine_subscription"] as JsonObject;
            if (previous is null || !DateTimeOffset.TryParse(PolarData.Text(previous, "polar_event_at"), out var oldStamp) || JsonData.Stamp(snapshot, "polar_event_at") >= oldStamp)
            {
                settings["dine_subscription"] = snapshot;
            }
            await Save(row, settings, "annual_scheduled", ct);
            await transaction.CommitAsync(ct);
        }
        return new()
        {
            ["success"] = true
        };
    }
    public async Task<JsonObject> CancelAsync(Guid organization, bool renew, CancellationToken ct)
    {
        if (renew)
        {
            options.RequireSales();
        }
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var row = await Workspace(organization, ct, true);
        NoPendingUpgrade(Settings(row));
        var subscription = await OwnedSubscription(row, ct);
        if (subscription is null)
        {
            return new()
            {
                ["success"] = true
            };
        }
        if (PolarData.Text(subscription, "status") is not ("active" or "paused"))
        {
            throw new DineFault(409, "dine.subscription_not_active");
        }
        var updated = await polar.SendAsync(HttpMethod.Patch, "/v1/subscriptions/" + PolarClient.Id(PolarData.Text(subscription, "id")), new()
        {
            ["cancel_at_period_end"] = !renew
        }, ct);
        BillingProjection.Owns(updated, organization, PolarData.Text(subscription, "customer_id"));
        if (PolarData.Text(updated, "id") != PolarData.Text(subscription, "id") || !options.IsProduct(PolarData.Text(updated, "product_id")))
        {
            throw PolarClient.Unavailable();
        }
        var settings = Settings(row);
        settings["dine_subscription"] = BillingProjection.Snapshot(updated, options);
        await Save(row, settings, renew ? "renewal_enabled" : "renewal_cancelled", ct);
        await transaction.CommitAsync(ct);
        return new()
        {
            ["success"] = true
        };
    }
    public async Task<bool> SyncAsync(string subscriptionId, CancellationToken ct)
    {
        var subscription = await polar.Subscription(subscriptionId, ct);
        if (!Guid.TryParseExact(PolarData.Text(JsonData.Obj(subscription["customer"]), "external_id"), "D", out Guid organization) || !options.IsProduct(PolarData.Text(subscription, "product_id")))
        {
            return false;
        }
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var row = await db.Workspaces.FromSqlInterpolated($"SELECT * FROM \"Workspaces\" WHERE \"OrganizationId\" = {organization} FOR UPDATE").SingleOrDefaultAsync(ct);
        if (row is null)
        {
            return false;
        }
        await db.Entry(row).ReloadAsync(ct);
        var settings = Settings(row);
        var previous = settings["dine_subscription"] as JsonObject;
        if (previous is null || PolarData.Text(previous, "polar_subscription_id") != PolarData.Text(subscription, "id"))
        {
            string checkoutId = PolarData.Text(subscription, "checkout_id");
            if (checkoutId.Length == 0)
            {
                return false;
            }
            var checkout = await polar.Checkout(checkoutId, ct);
            if (PolarData.Text(checkout, "external_customer_id") != organization.ToString() || PolarData.Text(checkout, "customer_id") != PolarData.Text(subscription, "customer_id"))
            {
                return false;
            }
            bool known = PolarData.Text(settings, "billing_checkout_id") == checkoutId;
            var metadata = checkout["metadata"] as JsonObject;
            bool reserved = metadata is not null && PolarData.Text(settings, "billing_checkout_attempt").Length > 0 && PolarData.Text(metadata, "dine_checkout_attempt") == PolarData.Text(settings, "billing_checkout_attempt") && PolarData.Text(metadata, "dine_organization_id") == organization.ToString();
            if (!known && !reserved)
            {
                return false;
            }
            if (reserved)
            {
                settings["billing_checkout_id"] = checkoutId;
            }
            if (PolarData.Text(checkout, "status") != "succeeded")
            {
                throw new DineFault(503, "dine.checkout_pending");
            }
            if (previous is not null && DateTimeOffset.TryParse(PolarData.Text(previous, "polar_subscription_created_at"), out var previousCreated) && JsonData.Stamp(subscription, "created_at") < previousCreated)
            {
                return false;
            }
        }
        var snapshot = BillingProjection.Snapshot(subscription, options);
        if (previous is not null && PolarData.Text(previous, "polar_subscription_id") == PolarData.Text(snapshot, "polar_subscription_id") && DateTimeOffset.TryParse(PolarData.Text(previous, "polar_event_at"), out var previousEvent) && JsonData.Stamp(snapshot, "polar_event_at") < previousEvent)
        {
            return false;
        }
        bool changed = !JsonNode.DeepEquals(previous, snapshot);
        if (settings["billing_upgrade_attempt"] is JsonObject attempt && PolarData.Text(attempt, "status") == "reserved" && PolarData.Text(attempt, "subscription_id") == PolarData.Text(subscription, "id") && DateTimeOffset.TryParse(PolarData.Text(attempt, "source_stamp"), out var sourceStamp) && JsonData.Stamp(snapshot, "polar_event_at") > sourceStamp)
        {
            attempt["status"] = "resolved";
            changed = true;
        }
        if (changed)
        {
            settings["dine_subscription"] = snapshot;
            await Save(row, settings, "subscription_synced", ct);
        }
        await transaction.CommitAsync(ct);
        return true;
    }
    private async Task<(BillingCustomerContext Context, JsonObject Order)> Order(Guid organization, string orderId, CancellationToken ct)
    {
        var context = await Customer(organization, ct) ?? throw JsonData.Missing();
        var order = await polar.SendAsync(HttpMethod.Get, "/v1/customer-portal/orders/" + PolarClient.Id(orderId), null, ct, context.Token);
        if (PolarData.Text(order, "id") != PolarClient.Id(orderId) || PolarData.Text(order, "customer_id") != PolarData.Text(context.Session, "customer_id") || !options.IsProduct(PolarData.Text(order, "product_id")))
        {
            throw JsonData.Missing();
        }
        return (context, order);
    }
    public async Task<JsonObject> PrepareInvoiceAsync(Guid organization, string orderId, bool generate, CancellationToken ct)
    {
        var (context, order) = await Order(organization, orderId, ct);
        if (order["invoice_number"] is null || PolarData.Text(order, "status") == "draft")
        {
            throw new DineFault(409, "dine.invoice_not_ready");
        }
        if (!JsonData.Bool(order, "is_invoice_generated") && (string.IsNullOrWhiteSpace(PolarData.Text(order, "billing_name")) || order["billing_address"] is null))
        {
            return new()
            {
                ["needs_details"] = true
            };
        }
        if (!JsonData.Bool(order, "is_invoice_generated") && generate)
        {
            _ = await polar.SendAsync(HttpMethod.Post, "/v1/customer-portal/orders/" + PolarClient.Id(orderId) + "/invoice", null, ct, context.Token);
        }
        try
        {
            _ = await polar.SendAsync(HttpMethod.Get, "/v1/customer-portal/orders/" + PolarClient.Id(orderId) + "/invoice", null, ct, context.Token);
            return new()
            {
                ["url"] = "/dashboard/settings/billing/invoices/" + PolarClient.Id(orderId)
            };
        }
        catch (DineFault fault) when (fault.Status == 404) { return new() { ["pending"] = true }; }
    }
    public async Task<JsonObject> InvoiceDetailsAsync(Guid organization, string orderId, JsonObject input, CancellationToken ct)
    {
        JsonData.Keys(input, "name", "line1", "city", "postal_code");
        string name = JsonData.Name(input, "name", 256), line = JsonData.Name(input, "line1", 200), city = JsonData.Name(input, "city", 100), postal = JsonData.Name(input, "postal_code", 20);
        var (context, order) = await Order(organization, orderId, ct);
        if (JsonData.Bool(order, "is_invoice_generated") || PolarData.Text(order, "status") is "draft" or "void")
        {
            throw new DineFault(409, "dine.invoice_immutable");
        }
        var address = order["billing_address"]?.DeepClone() as JsonObject ?? throw JsonData.Invalid();
        string country = PolarData.Text(address, "country");
        if (country.Length != 2 || new[] { "CU", "IR", "KP", "SY", "RU" }.Contains(country))
        {
            throw JsonData.Invalid();
        }
        address["line1"] = line;
        address["city"] = city;
        address["postal_code"] = postal;
        _ = await polar.SendAsync(HttpMethod.Patch, "/v1/customer-portal/orders/" + PolarClient.Id(orderId), new()
        {
            ["billing_name"] = name,
            ["billing_address"] = address
        }, ct, context.Token);
        return new()
        {
            ["saved"] = true
        };
    }
    public async Task<byte[]> InvoiceAsync(Guid organization, string orderId, CancellationToken ct)
    {
        try
        {
            var (context, _) = await Order(organization, orderId, ct);
            var invoice = await polar.SendAsync(HttpMethod.Get, "/v1/customer-portal/orders/" + PolarClient.Id(orderId) + "/invoice", null, ct, context.Token);
            if (!Uri.TryCreate(PolarData.Text(invoice, "url"), UriKind.Absolute, out var uri) || uri.Scheme != "https" || uri.Port != 443 || uri.UserInfo.Length > 0 || uri.Fragment.Length > 0 || !(configuration.GetSection("Polar:InvoiceAllowedHosts").Get<string[]>() ?? []).Contains(uri.Host, StringComparer.OrdinalIgnoreCase))
            {
                throw PolarClient.Unavailable();
            }
            using var client = clients.CreateClient("PolarInvoice");
            using var response = await client.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, ct);
            if (!response.IsSuccessStatusCode || response.Content.Headers.ContentLength > 10 * 1024 * 1024)
            {
                throw PolarClient.Unavailable();
            }
            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var output = new MemoryStream();
            byte[] buffer = new byte[16384];
            int count;
            while ((count = await stream.ReadAsync(buffer, ct)) > 0)
            {
                if (output.Length + count > 10 * 1024 * 1024)
                {
                    throw PolarClient.Unavailable();
                }
                await output.WriteAsync(buffer.AsMemory(0, count), ct);
            }
            byte[] bytes = output.ToArray();
            if (bytes.Length < 5 || !bytes.AsSpan(0, 5).SequenceEqual("%PDF-"u8))
            {
                throw PolarClient.Unavailable();
            }
            return bytes;
        }
        catch (Exception error) when (error is HttpRequestException or IOException || error is OperationCanceledException && !ct.IsCancellationRequested)
        {
            throw PolarClient.Unavailable();
        }
    }
}
