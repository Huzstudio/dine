using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using Huzstudio.AspNetCore;
using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public static class BillingAdminEndpoints
{
    public static void MapBillingAdministration(this WebApplication app)
    {
        var group = app.MapGroup("/internal/admin/v1/dine/billing");
        group.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            http.Response.Headers.CacheControl = "no-store";
            if (http.Request.QueryString.ToString().Length > 8192 || http.Request.Query.Any(x => x.Value.Count != 1))
            {
                return Results.BadRequest();
            }
            string? bodyHash = null;
            if (http.Request.Method == "POST")
            {
                if (http.Request.ContentLength is > 16384)
                {
                    return Results.BadRequest();
                }
                using var buffer = new MemoryStream();
                byte[] chunk = new byte[4096];
                int count;
                while ((count = await http.Request.Body.ReadAsync(chunk, http.RequestAborted)) > 0)
                {
                    if (buffer.Length + count > 16384)
                    {
                        return Results.BadRequest();
                    }
                    await buffer.WriteAsync(chunk.AsMemory(0, count), http.RequestAborted);
                }
                byte[] body = buffer.ToArray();
                bodyHash = Convert.ToHexString(SHA256.HashData(body));
                http.Items["billing-body"] = body;
            }
            string? actor = http.RequestServices.GetRequiredService<DineManagementAccess>().Actor(http.Request, DateTimeOffset.UtcNow, bodyHash);
            if (actor is null)
            {
                return Results.Unauthorized();
            }
            http.Items["billing-actor"] = actor;
            try
            {
                return await next(context);
            }
            catch (JsonException) { return Results.BadRequest(); }
        });
        group.MapGet("/catalog/products", async (CatalogAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.Products(ct)));
        group.MapGet("/discounts", async (int? page, CatalogAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.Discounts(page ?? 1, ct)));
        group.MapGet("/catalog/commands", async (int? page, CatalogAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.History(page ?? 1, ct)));
        group.MapPost("/catalog/preview", async (HttpContext http, CatalogAdminService service, CancellationToken ct) =>
        {
            var draft = JsonSerializer.Deserialize<CatalogDraft>((byte[])http.Items["billing-body"]!, StrictJson);
            return draft is null ? Results.BadRequest() : HuzstudioApiResults.Json(await service.Preview((string)http.Items["billing-actor"]!, draft, ct));
        });
        group.MapPost("/catalog/commands", async (HttpContext http, CatalogAdminService service, CancellationToken ct) =>
        {
            var request = JsonSerializer.Deserialize<BillingAdminRequest>((byte[])http.Items["billing-body"]!, StrictJson);
            return request is null ? Results.BadRequest() : HuzstudioApiResults.Json(await service.Execute((string)http.Items["billing-actor"]!, request, ct));
        });
        group.MapPost("/catalog/commands/{commandId:guid}/reconcile", async (Guid commandId, HttpContext http, CatalogAdminService service, CancellationToken ct) =>
        {
            var body = JsonNode.Parse((byte[])http.Items["billing-body"]!)?.AsObject();
            if (body is null || body.Count != 1 || body["reason"] is not JsonValue reason || !reason.TryGetValue<string>(out var value))
            {
                return Results.BadRequest();
            }
            return HuzstudioApiResults.Json(await service.Reconcile(commandId, (string)http.Items["billing-actor"]!, value, ct));
        });
        group.MapGet("/subscriptions", List);
        group.MapGet("/webhooks", async (int? page, DineDbContext db, CancellationToken ct) =>
        {
            int number = page ?? 1;
            if (number is < 1 or > 10000)
            {
                return Results.BadRequest();
            }
            var rows = db.Events.AsNoTracking().Where(x => x.Operation == "billing_webhook");
            int total = await rows.CountAsync(ct);
            return HuzstudioApiResults.Json(new
            {
                items = await rows.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id).Skip((number - 1) * 25).Take(25).Select(x => new { x.Id, x.Code, x.CreatedAt }).ToListAsync(ct),
                page = number,
                pages = Math.Max(1, (total + 24) / 25),
                total
            });
        });
        group.MapGet("/settings", async (BillingAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.Settings(ct)));
        group.MapGet("/catalog", async (BillingAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.Catalog(ct)));
        group.MapGet("/orders", async (Guid? businessId, int? page, string? status, BillingAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.Orders(businessId, page ?? 1, status, ct)));
        group.MapGet("/businesses/{id:guid}", async (Guid id, BillingAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.Detail(id, ct)));
        group.MapGet("/businesses/{id:guid}/provider", async (Guid id, BillingAdminService service, CancellationToken ct) => HuzstudioApiResults.Json(await service.Provider(id, ct)));
        group.MapGet("/businesses/{id:guid}/preview", async (Guid id, string action, string? period, string? orderId, long? amountMinor, HttpContext http, BillingAdminService service, CancellationToken ct) =>
            HuzstudioApiResults.Json(await service.Preview(id, (string)http.Items["billing-actor"]!, action, period, orderId, amountMinor, ct)));
        group.MapPost("/businesses/{id:guid}/commands/{commandId:guid}/reconcile", async (Guid id, Guid commandId, HttpContext http, BillingAdminService service, CancellationToken ct) =>
        {
            var body = JsonNode.Parse((byte[])http.Items["billing-body"]!)?.AsObject();
            if (body is null || body.Count != 1 || body["reason"] is not JsonValue reason || !reason.TryGetValue<string>(out var value))
            {
                return Results.BadRequest();
            }
            return HuzstudioApiResults.Json(await service.Reconcile(id, commandId, (string)http.Items["billing-actor"]!, value, ct));
        });
        group.MapGet("/businesses/{id:guid}/customer", async (Guid id, DineDbContext db, BillingService billing, CancellationToken ct) =>
        {
            var row = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (row is null)
            {
                return Results.NotFound();
            }
            var overview = await billing.OverviewAsync(row.OrganizationId, 1, ct);
            return HuzstudioApiResults.Json(new JsonObject { ["customer"] = JsonData.Clone(overview["customer"]), ["card"] = JsonData.Clone(overview["card"]), ["methodsCount"] = JsonData.Clone(overview["methods_count"]) });
        });
        group.MapGet("/businesses/{id:guid}/orders/{orderId:guid}/invoice", async (Guid id, Guid orderId, DineDbContext db, BillingService billing, CancellationToken ct) =>
        {
            var row = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (row is null)
            {
                return Results.NotFound();
            }
            return Results.File(await billing.InvoiceAsync(row.OrganizationId, orderId.ToString(), ct), "application/pdf", "invoice-" + orderId + ".pdf");
        });
        group.MapPost("/businesses/{id:guid}/commands", async (Guid id, HttpContext http, BillingAdminService service, CancellationToken ct) =>
        {
            var request = JsonSerializer.Deserialize<BillingAdminRequest>((byte[])http.Items["billing-body"]!, new JsonSerializerOptions(JsonSerializerDefaults.Web) { UnmappedMemberHandling = System.Text.Json.Serialization.JsonUnmappedMemberHandling.Disallow });
            return request is null ? Results.BadRequest() : HuzstudioApiResults.Json(await service.Execute(id, (string)http.Items["billing-actor"]!, request, ct));
        });
    }
    private static readonly JsonSerializerOptions StrictJson = new(JsonSerializerDefaults.Web) { UnmappedMemberHandling = System.Text.Json.Serialization.JsonUnmappedMemberHandling.Disallow };
    private static async Task<IResult> List(HttpContext http, DineDbContext db, DineManagementAccess access, CancellationToken ct)
    {
        var query = http.Request.Query;
        if (query.Keys.Any(x => x is not ("pageSize" or "cursor" or "search" or "tier" or "period" or "status")))
        {
            return Results.BadRequest();
        }
        int size = 25;
        if (query.ContainsKey("pageSize") && (!int.TryParse(query["pageSize"], out size) || size is < 1 or > 25))
        {
            return Results.BadRequest();
        }
        string search = query["search"].ToString().Trim(), tier = query["tier"].ToString(), period = query["period"].ToString(), status = query["status"].ToString(), cursor = query["cursor"].ToString();
        if (search.Length > 100 || tier is not ("" or "free" or "pro") || period is not ("" or "free" or "monthly" or "annual") || status.Length > 30 || cursor.Length > 4096)
        {
            return Results.BadRequest();
        }
        string binding = BillingAdminProjection.Hash(new JsonObject { ["search"] = search, ["tier"] = tier, ["period"] = period, ["status"] = status, ["kind"] = "billing-subscriptions" });
        string actor = (string)http.Items["billing-actor"]!;
        Guid? after = cursor.Length > 0 ? access.ReadCursor(cursor, actor, binding, size, false, DateTimeOffset.UtcNow) : null;
        if (cursor.Length > 0 && after is null)
        {
            return Results.BadRequest();
        }
        string pattern = "%" + search.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_") + "%";
        var rows = db.Workspaces.FromSqlInterpolated($"SELECT * FROM \"Workspaces\" WHERE COALESCE(\"Settings\" -> 'business_information' ->> 'company_name','') ILIKE {pattern}").AsNoTracking();
        if (after.HasValue)
        {
            rows = rows.Where(x => x.Id.CompareTo(after.Value) > 0);
        }
        var scanned = await rows.OrderBy(x => x.Id).Take(501).ToListAsync(ct);
        var items = new List<JsonObject>();
        Guid? last = null;
        foreach (var row in scanned.Take(500))
        {
            last = row.Id;
            var item = BillingAdminProjection.Subscription(row);
            if ((tier.Length == 0 || PolarData.Text(item, "tier") == tier) && (period.Length == 0 || PolarData.Text(item, "period") == period)
                && (status.Length == 0 || PolarData.Text(item, "providerStatus") == status || PolarData.Text(item, "status") == status))
            {
                items.Add(item);
            }
            if (items.Count == size)
            {
                break;
            }
        }
        return HuzstudioApiResults.Json(new
        {
            items,
            nextCursor = last.HasValue && scanned.Any(x => x.Id.CompareTo(last.Value) > 0) ? access.Cursor(last.Value, actor, binding, size, false, DateTimeOffset.UtcNow) : null
        });
    }
}
