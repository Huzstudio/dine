using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace Huzstudio.Dine;

public sealed class BillingAdminService(DineDbContext db, PolarClient polar, PolarOptions options, IDataProtectionProvider protection)
{
    private IDataProtector Quotes => protection.CreateProtector("Huzstudio.Dine.AdminBilling.Quote.v1");
    private async Task<WorkspaceRow> Workspace(Guid id, CancellationToken ct, bool locked = false)
    {
        var row = locked ? await db.Workspaces.FromSqlInterpolated($"SELECT * FROM \"Workspaces\" WHERE \"Id\" = {id} FOR UPDATE").SingleOrDefaultAsync(ct)
            : await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        if (row is null)
        {
            throw JsonData.Missing();
        }
        if (locked)
        {
            await db.Entry(row).ReloadAsync(ct);
        }
        return row;
    }
    private async Task<JsonObject> Subscription(WorkspaceRow row, CancellationToken ct)
    {
        var snapshot = JsonData.Obj(JsonData.Object(row.Settings)["dine_subscription"]);
        string id = PolarData.Text(snapshot, "polar_subscription_id");
        if (id.Length == 0)
        {
            throw new DineFault(409, "dine.no_subscription");
        }
        var value = await polar.Subscription(id, ct);
        BillingProjection.Owns(value, row.OrganizationId, PolarData.Text(snapshot, "polar_customer_id"));
        if (PolarData.Text(value, "id") != id || !options.IsProduct(PolarData.Text(value, "product_id")))
        {
            throw JsonData.Missing();
        }
        return value;
    }
    private async Task<JsonObject> Order(WorkspaceRow row, string id, CancellationToken ct)
    {
        var value = await polar.SendAsync(HttpMethod.Get, "/v1/orders/" + PolarClient.Id(id), null, ct);
        if (PolarData.Text(value, "id") != id || PolarData.Text(JsonData.Obj(value["customer"]), "external_id") != row.OrganizationId.ToString()
            || !options.IsProduct(PolarData.Text(value, "product_id")))
        {
            throw JsonData.Missing();
        }
        return value;
    }
    public async Task<JsonObject> Source(Guid id, string action, string? orderId, CancellationToken ct)
    {
        var row = await Workspace(id, ct);
        return action == "refund" ? await Order(row, orderId ?? "", ct) : await Subscription(row, ct);
    }
    public async Task<object> Detail(Guid id, CancellationToken ct)
    {
        var row = await Workspace(id, ct);
        return new
        {
            subscription = BillingAdminProjection.Subscription(row),
            commands = await db.BillingCommands.AsNoTracking().Where(x => x.OrganizationId == row.OrganizationId).OrderByDescending(x => x.CreatedAt).Take(100).ToListAsync(ct),
            events = await db.Events.AsNoTracking().Where(x => x.OrganizationId == row.OrganizationId && x.Operation == "billing").OrderByDescending(x => x.CreatedAt).Take(50).Select(x => new { x.Operation, x.Code, x.CreatedAt }).ToListAsync(ct)
        };
    }
    public async Task<object> Provider(Guid id, CancellationToken ct)
    {
        var row = await Workspace(id, ct);
        if (PolarData.Text(JsonData.Obj(JsonData.Object(row.Settings)["dine_subscription"]), "polar_subscription_id").Length == 0)
        {
            return new
            {
                subscription = (JsonObject?)null,
                checkedAt = DateTimeOffset.UtcNow
            };
        }
        var current = await Subscription(row, ct);
        return new
        {
            subscription = new JsonObject
            {
                ["id"] = PolarData.Text(current, "id"),
                ["status"] = PolarData.Text(current, "status"),
                ["amount"] = JsonData.Int(current, "amount"),
                ["currency"] = PolarData.Text(current, "currency").ToUpperInvariant(),
                ["periodEnd"] = JsonData.Clone(current["current_period_end"]),
                ["cancelAtPeriodEnd"] = JsonData.Bool(current, "cancel_at_period_end"),
                ["period"] = PolarData.Text(current, "product_id") == options.Product("annual") ? "annual" : "monthly",
                ["customerName"] = PolarData.Text(JsonData.Obj(current["customer"]), "name"),
                ["customerEmail"] = PolarData.Text(JsonData.Obj(current["customer"]), "email")
            },
            checkedAt = DateTimeOffset.UtcNow
        };
    }
    public async Task<object> Orders(Guid? businessId, int page, string? status, CancellationToken ct)
    {
        if (page is < 1 or > 10000 || status is not (null or "" or "paid" or "pending" or "refunded" or "partially_refunded" or "void" or "draft"))
        {
            throw JsonData.Invalid();
        }
        string path = "/v1/orders/?limit=25&sorting=-created_at&page=" + page + "&product_id=" + options.Product("monthly") + "&product_id=" + options.Product("annual");
        Guid? organization = null;
        if (businessId.HasValue)
        {
            organization = (await Workspace(businessId.Value, ct)).OrganizationId;
            path += "&external_customer_id=" + organization;
        }
        if (!string.IsNullOrEmpty(status))
        {
            path += "&status=" + status;
        }
        var result = await polar.SendAsync(HttpMethod.Get, path, null, ct);
        var values = JsonData.Array(result["items"]).Select(JsonData.Obj).ToArray();
        if (values.Length > 25 || values.Any(x => !options.IsProduct(PolarData.Text(x, "product_id")) || organization.HasValue && PolarData.Text(JsonData.Obj(x["customer"]), "external_id") != organization.ToString()))
        {
            throw PolarClient.Unavailable();
        }
        return new
        {
            items = values.Select(BillingAdminProjection.Order),
            page,
            pages = Math.Max(1, JsonData.Int(JsonData.Obj(result["pagination"]), "max_page", 1)),
            total = JsonData.Int(JsonData.Obj(result["pagination"]), "total_count"),
            checkedAt = DateTimeOffset.UtcNow
        };
    }
    private async Task<string> ReadAccess(string path, CancellationToken ct)
    {
        if (options.AccessToken.Length == 0)
        {
            return "unconfigured";
        }
        try
        {
            _ = await polar.SendAsync(HttpMethod.Get, path, null, ct);
            return "available";
        }
        catch (DineFault fault) { return fault.Code == "dine.billing_permission_missing" ? "missing_permission" : "unavailable"; }
        catch (OperationCanceledException) { return "unavailable"; }
    }
    public async Task<object> Settings(CancellationToken ct)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
        deadline.CancelAfter(TimeSpan.FromSeconds(2));
        var access = await Task.WhenAll(ReadAccess("/v1/orders/?limit=1", deadline.Token), ReadAccess("/v1/subscriptions/?limit=1", deadline.Token), ReadAccess("/v1/refunds/?limit=1", deadline.Token));
        return new
        {
            provider = "Polar",
            environment = options.Environment.Length > 0 ? options.Environment : "unconfigured",
            configured = options.AccessToken.Length > 0,
            ordersReadAccess = access[0],
            subscriptionsReadAccess = access[1],
            refundsReadAccess = access[2],
            webhookConfigured = options.WebhookSecret.Length > 0,
            liveSalesEnabled = options.LiveCheckoutEnabled,
            webhookPath = "/dine/v1/billing/webhook",
            monthlyProductId = options.MonthlyProductId,
            annualProductId = options.AnnualProductId,
            pendingCommands = await db.BillingCommands.CountAsync(x => x.Status == "pending" || x.Status == "unknown" || x.Status == "provider_pending", ct),
            failedWebhooksLast24Hours = await db.Events.CountAsync(x => x.Operation == "billing_webhook" && x.Code == "failed" && x.CreatedAt >= DateTimeOffset.UtcNow.AddDays(-1), ct),
            lastWebhook = await db.Events.AsNoTracking().Where(x => x.Operation == "billing_webhook").OrderByDescending(x => x.CreatedAt).Select(x => new { x.Code, x.CreatedAt }).FirstOrDefaultAsync(ct),
            lastBillingEvent = await db.Events.AsNoTracking().Where(x => x.Operation == "billing").OrderByDescending(x => x.CreatedAt).Select(x => new { x.Code, x.CreatedAt }).FirstOrDefaultAsync(ct),
            checkedAt = DateTimeOffset.UtcNow
        };
    }
    public async Task<object> Catalog(CancellationToken ct)
    {
        var monthly = BillingProjection.Price(await polar.SendAsync(HttpMethod.Get, "/v1/products/" + options.Product("monthly"), null, ct), "monthly");
        var annual = BillingProjection.Price(await polar.SendAsync(HttpMethod.Get, "/v1/products/" + options.Product("annual"), null, ct), "annual");
        return new
        {
            monthly,
            annual,
            checkedAt = DateTimeOffset.UtcNow
        };
    }
    public async Task<object> Preview(Guid id, string actor, string action, string? period, string? orderId, long? amountMinor, CancellationToken ct)
    {
        if (action is not ("cancel-renewal" or "renew" or "change-plan" or "refund" or "sync"))
        {
            throw JsonData.Invalid();
        }
        var row = await Workspace(id, ct);
        var settings = JsonData.Object(row.Settings);
        if (action != "sync")
        {
            WorkspaceData.RequireNoAdminBillingCommand(settings);
        }
        if (settings["billing_upgrade_attempt"] is JsonObject upgrade && PolarData.Text(upgrade, "status") == "reserved")
        {
            throw new DineFault(409, "dine.upgrade_pending");
        }
        var source = await Source(id, action, orderId, ct);
        JsonObject? price = null;
        if (action == "refund")
        {
            long available = Math.Max(0, (long)JsonData.Int(source, "net_amount") - JsonData.Int(source, "refunded_amount"));
            if (!JsonData.Bool(source, "paid") || amountMinor is null or < 1 or > int.MaxValue || amountMinor > available)
            {
                throw new DineFault(409, "dine.refund_amount_invalid");
            }
        }
        else if (action != "sync" && PolarData.Text(source, "status") != "active")
        {
            throw new DineFault(409, "dine.subscription_not_active");
        }
        if (action is "renew" or "change-plan")
        {
            options.RequireSales();
        }
        if (action == "change-plan")
        {
            _ = options.Product(period ?? "");
            if (JsonData.Bool(source, "cancel_at_period_end") || source["pending_update"] is not null || PolarData.Text(source, "product_id") == options.Product(period!))
            {
                throw new DineFault(409, "dine.plan_change_not_available");
            }
            price = BillingProjection.Price(await polar.SendAsync(HttpMethod.Get, "/v1/products/" + options.Product(period!), null, ct), period!);
            amountMinor = JsonData.Int(price, "amount");
        }
        string currency = price is not null ? PolarData.Text(price, "currency") : PolarData.Text(source, "currency").ToUpperInvariant();
        var quote = new BillingAdminQuote(id, row.OrganizationId, row.Version, actor, action, period, orderId, amountMinor, currency, BillingAdminProjection.Hash(source), DateTimeOffset.UtcNow.AddMinutes(10));
        return new
        {
            token = Quotes.Protect(JsonSerializer.Serialize(quote)),
            action,
            period,
            orderId,
            amountMinor,
            currency,
            effectiveAt = action is "change-plan" or "cancel-renewal" ? JsonData.Clone(source["current_period_end"]) : null,
            refundTaxCalculatedByProvider = action == "refund",
            expiresAt = quote.ExpiresAt
        };
    }
    public async Task<BillingCommandRow> Reconcile(Guid businessId, Guid commandId, string actor, string reason, CancellationToken ct)
    {
        if (reason.Trim().Length is < 5 or > 500 || reason.Any(char.IsControl))
        {
            throw JsonData.Invalid();
        }
        var workspace = await Workspace(businessId, ct);
        var command = await db.BillingCommands.SingleOrDefaultAsync(x => x.Id == commandId && x.OrganizationId == workspace.OrganizationId, ct) ?? throw JsonData.Missing();
        if (command.Status is "completed" or "rejected")
        {
            return command;
        }
        if (PolarData.Text(JsonData.Object(workspace.Settings), "billing_admin_pending") != command.Id.ToString())
        {
            throw JsonData.Conflict();
        }
        if (command.CreatedAt > DateTimeOffset.UtcNow.AddMinutes(-2))
        {
            throw new DineFault(409, "dine.billing_command_in_flight");
        }
        string outcome = command.Status;
        JsonObject? subscription = null;
        if (command.Action == "refund")
        {
            var order = await Order(workspace, command.TargetId!, ct);
            var refunds = await polar.SendAsync(HttpMethod.Get, "/v1/refunds/?limit=100&order_id=" + PolarClient.Id(command.TargetId!), null, ct);
            var matches = JsonData.Array(refunds["items"]).Select(JsonData.Obj).Where(x => PolarData.Text(JsonData.Obj(x["metadata"]), "dine_admin_command_id") == command.Id.ToString()).ToArray();
            if (matches.Length > 1)
            {
                throw PolarClient.Unavailable();
            }
            if (matches.Length == 1)
            {
                var refund = matches[0];
                if (PolarData.Text(refund, "order_id") != command.TargetId || PolarData.Text(refund, "customer_id") != PolarData.Text(order, "customer_id") || JsonData.Int(refund, "amount") != command.AmountMinor || PolarData.Text(refund, "currency").ToUpperInvariant() != command.Currency)
                {
                    throw PolarClient.Unavailable();
                }
                command.ProviderId = PolarClient.Id(PolarData.Text(refund, "id"));
                outcome = PolarData.Text(refund, "status") switch
                {
                    "succeeded" => "completed",
                    "failed" or "canceled" => "rejected",
                    _ => "provider_pending"
                };
            }
        }
        else
        {
            subscription = await Subscription(workspace, ct);
            bool matches = command.Action switch
            {
                "cancel-renewal" => JsonData.Bool(subscription, "cancel_at_period_end"),
                "renew" => !JsonData.Bool(subscription, "cancel_at_period_end"),
                "change-plan" => PolarData.Text(subscription, "product_id") == options.Product(command.Period!) || subscription["pending_update"] is JsonObject pending && PolarData.Text(pending, "product_id") == options.Product(command.Period!),
                "sync" => true,
                _ => false
            };
            if (matches)
            {
                outcome = "completed";
            }
        }
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var row = await Workspace(businessId, ct, true);
        var settings = JsonData.Object(row.Settings);
        if (PolarData.Text(settings, "billing_admin_pending") != command.Id.ToString())
        {
            throw JsonData.Conflict();
        }
        command.Status = outcome;
        command.CompletedAt = DateTimeOffset.UtcNow;
        if (outcome is "completed" or "rejected")
        {
            settings.Remove("billing_admin_pending");
        }
        if (subscription is not null)
        {
            var snapshot = BillingProjection.Snapshot(subscription, options);
            var previous = settings["dine_subscription"] as JsonObject;
            if (previous is null || !DateTimeOffset.TryParse(PolarData.Text(previous, "polar_event_at"), out var stamp) || JsonData.Stamp(snapshot, "polar_event_at") >= stamp)
            {
                settings["dine_subscription"] = snapshot;
            }
        }
        row.Settings = settings.ToJsonString();
        row.Version = Guid.NewGuid();
        db.BillingCommands.Add(new()
        {
            Id = Guid.NewGuid(),
            OrganizationId = row.OrganizationId,
            ActorId = actor,
            Action = "reconcile",
            Reason = reason.Trim(),
            TargetId = command.Id.ToString(),
            Status = "checked",
            CompletedAt = DateTimeOffset.UtcNow
        });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return command;
    }
    public async Task<BillingCommandRow> Execute(Guid id, string actor, BillingAdminRequest request, CancellationToken ct)
    {
        if (request.CommandId == Guid.Empty || request.Reason is null || request.Reason.Trim().Length is < 5 or > 500 || request.Reason.Any(char.IsControl) || request.Token is null || request.Token.Length > 8192)
        {
            throw JsonData.Invalid();
        }
        string fingerprint = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(request))));
        var existing = await db.BillingCommands.AsNoTracking().SingleOrDefaultAsync(x => x.Id == request.CommandId, ct);
        if (existing is not null)
        {
            var owner = await Workspace(id, ct);
            if (existing.ActorId != actor || existing.OrganizationId != owner.OrganizationId || existing.Fingerprint != fingerprint)
            {
                throw JsonData.Conflict();
            }
            return existing;
        }
        BillingAdminQuote quote;
        try
        {
            quote = JsonSerializer.Deserialize<BillingAdminQuote>(Quotes.Unprotect(request.Token)) ?? throw JsonData.Invalid();
        }
        catch (Exception error) when (error is CryptographicException or JsonException) { throw new DineFault(409, "dine.billing_quote_expired"); }
        if (quote.BusinessId != id || quote.Actor != actor || quote.Action != request.Action || quote.ExpiresAt <= DateTimeOffset.UtcNow || quote.Action is not ("cancel-renewal" or "renew" or "change-plan" or "refund" or "sync"))
        {
            throw new DineFault(409, "dine.billing_quote_expired");
        }
        var command = new BillingCommandRow
        {
            Id = request.CommandId,
            OrganizationId = quote.OrganizationId,
            ActorId = actor,
            Action = quote.Action,
            Reason = request.Reason.Trim(),
            Fingerprint = fingerprint,
            TargetId = quote.OrderId,
            Period = quote.Period,
            AmountMinor = quote.AmountMinor,
            Currency = quote.Currency
        };
        await using (var transaction = await db.Database.BeginTransactionAsync(ct))
        {
            var row = await Workspace(id, ct, true);
            var settings = JsonData.Object(row.Settings);
            if (row.OrganizationId != quote.OrganizationId || row.Version != quote.Version)
            {
                throw new DineFault(412, "dine.billing_version_changed");
            }
            if (quote.Action != "sync")
            {
                WorkspaceData.RequireNoAdminBillingCommand(settings);
            }
            else if (settings["billing_admin_pending"] is not null)
            {
                throw new DineFault(409, "dine.billing_command_pending");
            }
            if (settings["billing_upgrade_attempt"] is JsonObject upgrade && PolarData.Text(upgrade, "status") == "reserved")
            {
                throw new DineFault(409, "dine.upgrade_pending");
            }
            settings["billing_admin_pending"] = command.Id.ToString();
            row.Settings = settings.ToJsonString();
            row.Version = Guid.NewGuid();
            db.BillingCommands.Add(command);
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        bool sent = false;
        JsonObject? updated = null;
        try
        {
            var source = await Source(id, quote.Action, quote.OrderId, ct);
            if (BillingAdminProjection.Hash(source) != quote.SourceHash)
            {
                throw new DineFault(409, "dine.billing_quote_changed");
            }
            if (quote.Action == "change-plan")
            {
                options.RequireSales();
                var price = BillingProjection.Price(await polar.SendAsync(HttpMethod.Get, "/v1/products/" + options.Product(quote.Period!), null, ct), quote.Period!);
                if (JsonData.Int(price, "amount") != quote.AmountMinor || PolarData.Text(price, "currency") != quote.Currency)
                {
                    throw new DineFault(409, "dine.billing_quote_changed");
                }
            }
            if (quote.Action == "renew")
            {
                options.RequireSales();
            }
            if (quote.Action == "refund")
            {
                sent = true;
                var refund = await polar.SendAsync(HttpMethod.Post, "/v1/refunds/", new JsonObject
                {
                    ["order_id"] = quote.OrderId,
                    ["amount"] = quote.AmountMinor,
                    ["reason"] = "other",
                    ["comment"] = "Dine admin request " + command.Id,
                    ["revoke_benefits"] = false,
                    ["metadata"] = new JsonObject { ["dine_admin_command_id"] = command.Id.ToString() }
                }, ct);
                if (PolarData.Text(refund, "order_id") != quote.OrderId || PolarData.Text(refund, "customer_id") != PolarData.Text(source, "customer_id")
                    || JsonData.Int(refund, "amount") != quote.AmountMinor || PolarData.Text(refund, "currency").ToUpperInvariant() != quote.Currency)
                {
                    throw PolarClient.Unavailable();
                }
                command.ProviderId = PolarClient.Id(PolarData.Text(refund, "id"));
                command.Status = PolarData.Text(refund, "status") switch
                {
                    "succeeded" => "completed",
                    "failed" or "canceled" => "rejected",
                    _ => "provider_pending"
                };
            }
            else if (quote.Action == "sync")
            {
                updated = source;
                command.Status = "completed";
            }
            else
            {
                var body = quote.Action == "change-plan" ? new JsonObject { ["product_id"] = options.Product(quote.Period!), ["proration_behavior"] = "next_period" }
                    : new JsonObject { ["cancel_at_period_end"] = quote.Action == "cancel-renewal" };
                sent = true;
                var response = await polar.SendAsync(HttpMethod.Patch, "/v1/subscriptions/" + PolarClient.Id(PolarData.Text(source, "id")), body, ct);
                BillingProjection.Owns(response, quote.OrganizationId, PolarData.Text(source, "customer_id"));
                if (PolarData.Text(response, "id") != PolarData.Text(source, "id") || !options.IsProduct(PolarData.Text(response, "product_id")))
                {
                    throw PolarClient.Unavailable();
                }
                bool applied = quote.Action switch
                {
                    "cancel-renewal" => JsonData.Bool(response, "cancel_at_period_end"),
                    "renew" => !JsonData.Bool(response, "cancel_at_period_end"),
                    "change-plan" => PolarData.Text(response, "product_id") == options.Product(quote.Period!) || response["pending_update"] is JsonObject pending && PolarData.Text(pending, "product_id") == options.Product(quote.Period!),
                    _ => false
                };
                if (!applied)
                {
                    throw PolarClient.Unavailable();
                }
                updated = response;
                command.ProviderId = PolarData.Text(response, "id");
                command.Status = "completed";
            }
        }
        catch (Exception error) when (error is DineFault or HttpRequestException or OperationCanceledException or IOException) { command.Status = sent ? "unknown" : "rejected"; }
        using var cleanup = new CancellationTokenSource(TimeSpan.FromSeconds(3));
        await using (var transaction = await db.Database.BeginTransactionAsync(cleanup.Token))
        {
            var row = await Workspace(id, cleanup.Token, true);
            var settings = JsonData.Object(row.Settings);
            if (updated is not null)
            {
                var snapshot = BillingProjection.Snapshot(updated, options);
                var previous = settings["dine_subscription"] as JsonObject;
                if (previous is null || !DateTimeOffset.TryParse(PolarData.Text(previous, "polar_event_at"), out var stamp) || JsonData.Stamp(snapshot, "polar_event_at") >= stamp)
                {
                    settings["dine_subscription"] = snapshot;
                }
            }
            if (command.Status is "completed" or "rejected")
            {
                if (PolarData.Text(settings, "billing_admin_pending") == command.Id.ToString())
                {
                    settings.Remove("billing_admin_pending");
                }
            }
            row.Settings = settings.ToJsonString();
            row.Version = Guid.NewGuid();
            command.CompletedAt = DateTimeOffset.UtcNow;
            db.Events.Add(new()
            {
                OrganizationId = row.OrganizationId,
                Operation = "billing",
                Code = "admin_" + command.Action.Replace('-', '_') + "_" + command.Status
            });
            await db.SaveChangesAsync(cleanup.Token);
            await transaction.CommitAsync(cleanup.Token);
        }
        return command;
    }
}
