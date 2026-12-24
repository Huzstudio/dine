using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;

namespace Huzstudio.Dine;

public sealed class CatalogAdminService(DineDbContext db, PolarClient polar, PolarOptions options, IDataProtectionProvider protection)
{
    private IDataProtector Quotes => protection.CreateProtector("Huzstudio.Dine.CommercialCatalog.v1");
    private string Configuration => options.Environment + ":" + options.Product("monthly") + ":" + options.Product("annual");
    private static string Hash(JsonObject value) => BillingAdminProjection.Hash(value);
    private static void Text(string? value, int min, int max)
    {
        if (value is null || value.Trim().Length < min || value.Trim().Length > max || value.Any(char.IsControl))
        {
            throw JsonData.Invalid();
        }
    }
    private static string[] ProductIds(JsonObject discount) => JsonData.Array(discount["products"]).Select(x => x is JsonObject product ? PolarData.Text(product, "id") : x?.GetValue<string>() ?? "").ToArray();
    private bool Scoped(JsonObject discount)
    {
        string[] ids = ProductIds(discount);
        return ids.Length is >= 1 and <= 2 && ids.Distinct().Count() == ids.Length && ids.All(options.IsProduct);
    }
    private async Task<JsonObject> Product(string period, CancellationToken ct)
    {
        string id = options.Product(period);
        var value = await polar.SendAsync(HttpMethod.Get, "/v1/products/" + id, null, ct);
        if (PolarData.Text(value, "id") != id)
        {
            throw PolarClient.Unavailable();
        }
        _ = BillingProjection.Price(value, period);
        return value;
    }
    private async Task<JsonObject> Discount(string id, CancellationToken ct)
    {
        var value = await polar.SendAsync(HttpMethod.Get, "/v1/discounts/" + PolarClient.Id(id), null, ct);
        if (PolarData.Text(value, "id") != id || !Scoped(value))
        {
            throw JsonData.Missing();
        }
        return value;
    }
    public async Task<object> Products(CancellationToken ct)
    {
        var items = new JsonArray();
        foreach (string period in new[] { "monthly", "annual" })
        {
            var product = await Product(period, ct);
            var value = BillingProjection.Price(product, period);
            value["id"] = options.Product(period);
            value["period"] = period;
            value["name"] = PolarData.Text(product, "name");
            value["description"] = PolarData.Text(product, "description");
            items.Add(value);
        }
        return new
        {
            items,
            checkedAt = DateTimeOffset.UtcNow
        };
    }
    public async Task<object> Discounts(int page, CancellationToken ct)
    {
        if (page is < 1 or > 10000)
        {
            throw JsonData.Invalid();
        }
        var response = await DiscountPage(page, ct);
        var items = JsonData.Array(response["items"]).Select(JsonData.Obj).Where(Scoped).Select(DiscountView).ToArray();
        return new
        {
            items,
            page,
            pages = Math.Max(1, JsonData.Int(JsonData.Obj(response["pagination"]), "max_page", 1)),
            checkedAt = DateTimeOffset.UtcNow
        };
    }
    private Task<JsonObject> DiscountPage(int page, CancellationToken ct) => polar.SendAsync(HttpMethod.Get,
        "/v1/discounts/?limit=25&page=" + page + "&sorting=-created_at", null, ct);
    private JsonObject DiscountView(JsonObject x)
    {
        var view = new JsonObject();
        foreach (string key in new[] { "id", "name", "code", "type", "basis_points", "amounts", "amount", "currency", "duration", "duration_in_months", "starts_at", "ends_at", "max_redemptions", "max_redemptions_per_customer", "redemptions_count" })
        {
            view[key] = x[key]?.DeepClone();
        }
        view["periods"] = new JsonArray(ProductIds(x).Select(id => JsonValue.Create(id == options.Product("monthly") ? "monthly" : "annual")).ToArray());
        return view;
    }
    public async Task<object> History(int page, CancellationToken ct)
    {
        if (page is < 1 or > 10000)
        {
            throw JsonData.Invalid();
        }
        int total = await db.CatalogCommands.CountAsync(ct);
        return new
        {
            items = await db.CatalogCommands.AsNoTracking().OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((page - 1) * 25).Take(25).ToListAsync(ct),
            page,
            pages = Math.Max(1, (total + 24) / 25),
            pending = await db.CatalogCommands.AnyAsync(x => x.Status == "pending" || x.Status == "unknown", ct)
        };
    }
    private async Task<JsonObject> Source(string action, string? target, string? period, CancellationToken ct)
    {
        if (action == "product-update")
        {
            return await Product(period ?? "", ct);
        }
        if (action is "discount-update" or "discount-delete")
        {
            return await Discount(target ?? "", ct);
        }
        if (action != "discount-create")
        {
            throw JsonData.Invalid();
        }
        // Bind creation to both current products and currencies.
        return new JsonObject { ["monthly"] = await Product("monthly", ct), ["annual"] = await Product("annual", ct) };
    }
    public async Task<object> Preview(string actor, CatalogDraft draft, CancellationToken ct)
    {
        var source = await Source(draft.Action, draft.TargetId, draft.Period, ct);
        var payload = await Payload(draft, source, ct);
        var quote = new CatalogQuote(actor, draft.Action, draft.TargetId, draft.Period, payload, Hash(source), Configuration, DateTimeOffset.UtcNow.AddMinutes(10));
        return new
        {
            token = Quotes.Protect(JsonSerializer.Serialize(quote)),
            action = draft.Action,
            before = draft.Action == "product-update" ? BillingProjection.Price(source, draft.Period!) : draft.Action == "discount-create" ? null : DiscountView(source),
            after = payload,
            expiresAt = quote.ExpiresAt
        };
    }
    private async Task<JsonObject> Payload(CatalogDraft d, JsonObject source, CancellationToken ct)
    {
        if (d.Action == "discount-delete")
        {
            return new();
        }
        Text(d.Name, 1, 100);
        if (d.Action == "product-update")
        {
            if (d.AmountMinor is null or < 1 || (d.Description?.Length ?? 0) > 2000)
            {
                throw JsonData.Invalid();
            }
            var price = BillingProjection.Price(source, d.Period!);
            return new()
            {
                ["name"] = d.Name!.Trim(),
                ["description"] = d.Description ?? "",
                ["prices"] = new JsonArray(new JsonObject { ["amount_type"] = "fixed", ["price_amount"] = d.AmountMinor, ["price_currency"] = PolarData.Text(price, "currency").ToLowerInvariant() })
            };
        }
        Text(d.Code, 3, 32);
        if (d.Code!.Any(c => !char.IsAsciiLetterOrDigit(c) && c != '-') || d.Type is not ("fixed" or "percentage") || d.Duration is not ("once" or "forever" or "repeating")
            || d.Duration == "repeating" && d.DurationInMonths is not (>= 1 and <= 999) || d.Duration != "repeating" && d.DurationInMonths is not null
            || d.MaxRedemptions is < 1 || d.MaxRedemptionsPerCustomer is < 1 || d.StartsAt.HasValue && d.EndsAt.HasValue && d.StartsAt >= d.EndsAt
            || d.EndsAt <= DateTimeOffset.UtcNow && d.Action == "discount-create"
            || d.Periods is null || d.Periods.Length is < 1 or > 2 || d.Periods.Distinct().Count() != d.Periods.Length)
        {
            throw JsonData.Invalid();
        }
        if (d.Action == "discount-update" && d.MaxRedemptions < JsonData.Int(source, "redemptions_count"))
        {
            throw JsonData.Invalid();
        }
        var ids = d.Periods.Select(options.Product).ToArray();
        var body = new JsonObject
        {
            ["name"] = d.Name!.Trim(),
            ["code"] = d.Code!.ToUpperInvariant(),
            ["type"] = d.Type,
            ["duration"] = d.Duration,
            ["starts_at"] = d.StartsAt?.ToUniversalTime().ToString("O"),
            ["ends_at"] = d.EndsAt?.ToUniversalTime().ToString("O"),
            ["max_redemptions"] = d.MaxRedemptions,
            ["max_redemptions_per_customer"] = d.MaxRedemptionsPerCustomer,
            ["products"] = new JsonArray(ids.Select(x => JsonValue.Create(x)).ToArray())
        };
        if (d.Duration == "repeating" || d.Action == "discount-update")
        {
            body["duration_in_months"] = d.DurationInMonths;
        }
        if (d.Type == "percentage")
        {
            if (d.BasisPoints is null or < 1 or > 10000)
            {
                throw JsonData.Invalid();
            }
            body["basis_points"] = d.BasisPoints;
        }
        else
        {
            if (d.AmountMinor is null or < 1)
            {
                throw JsonData.Invalid();
            }
            string? currency = null;
            foreach (string period in d.Periods)
            {
                var product = d.Action == "discount-create" ? source[period]!.AsObject() : await Product(period, ct);
                string current = PolarData.Text(BillingProjection.Price(product, period), "currency").ToLowerInvariant();
                if (currency is not null && currency != current)
                {
                    throw JsonData.Invalid();
                }
                currency = current;
            }
            body["amounts"] = new JsonObject { [currency!] = d.AmountMinor };
        }
        return body;
    }
    public async Task<CatalogCommandRow> Execute(string actor, BillingAdminRequest request, CancellationToken ct)
    {
        Text(request.Reason, 5, 500);
        if (request.CommandId == Guid.Empty || request.Token is null || request.Token.Length > 12000)
        {
            throw JsonData.Invalid();
        }
        string fingerprint = Hash(new JsonObject { ["request"] = JsonSerializer.SerializeToNode(request) });
        CatalogQuote quote;
        try
        {
            quote = JsonSerializer.Deserialize<CatalogQuote>(Quotes.Unprotect(request.Token)) ?? throw JsonData.Invalid();
        }
        catch (Exception e) when (e is CryptographicException or JsonException) { throw JsonData.Conflict(); }
        CatalogCommandRow command;
        await using (var tx = await db.Database.BeginTransactionAsync(ct))
        {
            await Lock(ct);
            var existing = await db.CatalogCommands.AsNoTracking().SingleOrDefaultAsync(x => x.Id == request.CommandId, ct);
            if (existing is not null)
            {
                if (existing.Actor != actor || existing.Fingerprint != fingerprint)
                {
                    throw JsonData.Conflict();
                }
                return existing;
            }
            if (quote.Actor != actor || quote.Action != request.Action || quote.Configuration != Configuration || quote.ExpiresAt <= DateTimeOffset.UtcNow)
            {
                throw JsonData.Conflict();
            }
            if (await db.CatalogCommands.AnyAsync(x => x.Status == "pending" || x.Status == "unknown", ct))
            {
                throw new DineFault(409, "dine.catalog_command_pending");
            }
            var source = await Source(quote.Action, quote.TargetId, quote.Period, ct);
            if (Hash(source) != quote.SourceHash)
            {
                throw new DineFault(412, "dine.catalog_changed");
            }
            var payload = quote.Payload.DeepClone().AsObject();
            if (quote.Action != "discount-delete")
            {
                var metadata = quote.Action == "discount-create" ? new JsonObject() : (source["metadata"] as JsonObject ?? new JsonObject()).DeepClone().AsObject();
                metadata["dine_catalog_command_id"] = request.CommandId.ToString();
                payload["metadata"] = metadata;
            }
            command = new()
            {
                Id = request.CommandId,
                Actor = actor,
                Action = quote.Action,
                TargetId = quote.Action == "product-update" ? options.Product(quote.Period!) : quote.TargetId,
                Period = quote.Period,
                Payload = payload.ToJsonString(),
                Fingerprint = fingerprint,
                Reason = request.Reason.Trim()
            };
            db.CatalogCommands.Add(command);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        }
        try
        {
            var payload = JsonData.Object(command.Payload);
            string path = command.Action == "product-update" ? "/v1/products/" + PolarClient.Id(command.TargetId!) : "/v1/discounts/" + (command.Action == "discount-create" ? "" : PolarClient.Id(command.TargetId!));
            var response = await polar.SendAsync(command.Action == "discount-create" ? HttpMethod.Post : command.Action == "discount-delete" ? HttpMethod.Delete : HttpMethod.Patch, path, command.Action == "discount-delete" ? null : payload, ct, catalogWrite: true);
            if (command.Action != "discount-delete" && !Matches(command, response))
            {
                throw PolarClient.Unavailable();
            }
            command.ProviderId = command.Action == "discount-delete" ? command.TargetId : PolarClient.Id(PolarData.Text(response, "id"));
            command.Status = "completed";
        }
        catch (Exception e) when (e is DineFault or HttpRequestException or IOException or OperationCanceledException)
        {
            command.Status = e is DineFault { Code: "dine.catalog_provider_rejected" or "dine.billing_permission_missing" or "dine.billing_unconfigured" } ? "rejected" : "unknown";
        }
        using var cleanup = new CancellationTokenSource(TimeSpan.FromSeconds(3));
        command.CompletedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(cleanup.Token);
        return command;
    }
    private Task Lock(CancellationToken ct) => db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(6103050)", ct);
    private bool Matches(CatalogCommandRow command, JsonObject response)
    {
        var expected = JsonData.Object(command.Payload);
        if (PolarData.Text(JsonData.Obj(response["metadata"]), "dine_catalog_command_id") != command.Id.ToString()
            || command.TargetId is not null && PolarData.Text(response, "id") != command.TargetId)
        {
            return false;
        }
        if (command.Action == "product-update")
        {
            var price = BillingProjection.Price(response, command.Period!);
            var wanted = expected["prices"]![0]!;
            return JsonData.Int(price, "amount") == wanted["price_amount"]!.GetValue<int>() && PolarData.Text(price, "currency").ToLowerInvariant() == wanted["price_currency"]!.GetValue<string>()
                && PolarData.Text(response, "name") == PolarData.Text(expected, "name") && PolarData.Text(response, "description") == PolarData.Text(expected, "description");
        }
        if (!Scoped(response))
        {
            return false;
        }
        foreach (var pair in expected.Where(x => x.Key != "metadata"))
        {
            if (pair.Key == "products")
            {
                if (!ProductIds(response).Order().SequenceEqual(JsonData.Array(pair.Value).Select(x => x!.GetValue<string>()).Order()))
                {
                    return false;
                }
            }
            else if (pair.Key is "starts_at" or "ends_at")
            {
                if (pair.Value is null ? response[pair.Key] is not null : !DateTimeOffset.TryParse(PolarData.Text(response, pair.Key), out var actual) || actual != DateTimeOffset.Parse(pair.Value.GetValue<string>(), System.Globalization.CultureInfo.InvariantCulture))
                {
                    return false;
                }
            }
            else if (!JsonNode.DeepEquals(pair.Value, response[pair.Key]))
            {
                return false;
            }
        }
        return true;
    }
    public async Task<CatalogCommandRow> Reconcile(Guid id, string actor, string reason, CancellationToken ct)
    {
        Text(reason, 5, 500);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await Lock(ct);
        var command = await db.CatalogCommands.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw JsonData.Missing();
        await db.Entry(command).ReloadAsync(ct);
        if (command.Status is "completed" or "rejected" or "checked")
        {
            return command;
        }
        if (command.CreatedAt > DateTimeOffset.UtcNow.AddMinutes(-2))
        {
            throw JsonData.Conflict();
        }
        JsonObject? match = null;
        if (command.Action == "discount-create")
        {
            // At most 250 records per request. Absence never permits reissuing a write.
            for (int page = 1; page <= 10; page++)
            {
                var result = await DiscountPage(page, ct);
                var candidates = JsonData.Array(result["items"]).Select(JsonData.Obj).Where(x => Scoped(x) && Matches(command, x)).ToArray();
                if (candidates.Length > 1 || match is not null && candidates.Length > 0)
                {
                    throw PolarClient.Unavailable();
                }
                if (candidates.Length == 1)
                {
                    match = candidates[0];
                }
                if (page >= JsonData.Int(JsonData.Obj(result["pagination"]), "max_page", 1))
                {
                    break;
                }
                if (page == 10)
                {
                    throw PolarClient.Unavailable();
                }
            }
        }
        else
        {
            try
            {
                var value = command.Action == "product-update" ? await Product(command.Period!, ct) : await Discount(command.TargetId!, ct);
                if (command.Action != "discount-delete" && Matches(command, value))
                {
                    match = value;
                }
            }
            catch (DineFault fault) when (fault.Code == "dine.provider_resource_not_found" && command.Action == "discount-delete")
            {
                match = new JsonObject { ["id"] = command.TargetId };
            }
        }
        if (match is not null)
        {
            command.Status = "completed";
            command.ProviderId = PolarClient.Id(PolarData.Text(match, "id"));
            command.CompletedAt = DateTimeOffset.UtcNow;
        }
        db.Events.Add(new()
        {
            OrganizationId = Guid.Empty,
            Operation = "billing_catalog",
            Code = "reconcile_" + command.Status
        });
        db.CatalogCommands.Add(new()
        {
            Id = Guid.NewGuid(),
            Actor = actor,
            Action = "reconcile",
            TargetId = command.Id.ToString(),
            Reason = reason.Trim(),
            Status = "checked",
            CompletedAt = DateTimeOffset.UtcNow
        });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return command;
    }
}
