using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Huzstudio.Dine;

public static class BillingEndpoints
{
    private static IResult Json(JsonNode? value) => Results.Json(JsonData.Wire(value));
    private static async Task<JsonObject> Body(HttpContext http)
    {
        try
        {
            return JsonData.Obj(JsonData.Wire(await JsonNode.ParseAsync(http.Request.Body, documentOptions: new()
            {
                MaxDepth = 32
            }, cancellationToken: http.RequestAborted), true));
        }
        catch (JsonException) { throw JsonData.Invalid(); }
    }
    public static void MapDineBilling(this WebApplication app)
    {
        var billing = app.MapGroup("/dine/v1/organizations/{organizationId:guid}/billing").RequireAuthorization("Dine").AddEndpointFilter<BillingAccessFilter>();
        billing.MapGet("", async (Guid organizationId, int? page, BillingService service, CancellationToken ct) => Json(await service.OverviewAsync(organizationId, page ?? 1, ct)));
        billing.MapGet("/history", async (Guid organizationId, int? page, BillingService service, CancellationToken ct) => Json(await service.OverviewAsync(organizationId, page ?? 1, ct)));
        billing.MapPost("/checkout", async (Guid organizationId, HttpContext http, BillingService service, CancellationToken ct) => { var body = await Body(http); JsonData.Keys(body, "period"); return Json(await service.CheckoutAsync(organizationId, JsonData.Text(body, "period"), ct)); });
        billing.MapPost("/cancel-renewal", async (Guid organizationId, BillingService service, CancellationToken ct) => Json(await service.CancelAsync(organizationId, false, ct)));
        billing.MapPost("/renew", async (Guid organizationId, BillingService service, CancellationToken ct) => Json(await service.CancelAsync(organizationId, true, ct)));
        billing.MapPost("/portal", async (Guid organizationId, BillingService service, CancellationToken ct) => Json(await service.PortalAsync(organizationId, false, "tr", ct)));
        billing.MapPost("/payment-method", async (Guid organizationId, HttpContext http, BillingService service, CancellationToken ct) => { var body = await Body(http); JsonData.Keys(body, "locale"); return Json(await service.PortalAsync(organizationId, true, JsonData.Text(body, "locale", "tr"), ct)); });
        billing.MapPost("/annual-upgrade/preview", async (Guid organizationId, BillingService service, CancellationToken ct) => Json(await service.PreviewUpgradeAsync(organizationId, ct)));
        billing.MapPost("/annual-upgrade", async (Guid organizationId, HttpContext http, BillingService service, CancellationToken ct) => { var body = await Body(http); JsonData.Keys(body, "token"); return Json(await service.ConfirmUpgradeAsync(organizationId, JsonData.Text(body, "token"), ct)); });
        billing.MapPost("/orders/{orderId:guid}/invoice", async (Guid organizationId, Guid orderId, HttpContext http, BillingService service, CancellationToken ct) => { var body = await Body(http); JsonData.Keys(body, "generate_if_missing"); return Json(await service.PrepareInvoiceAsync(organizationId, orderId.ToString(), JsonData.Bool(body, "generate_if_missing", true), ct)); });
        billing.MapPut("/orders/{orderId:guid}/details", async (Guid organizationId, Guid orderId, HttpContext http, BillingService service, CancellationToken ct) => Json(await service.InvoiceDetailsAsync(organizationId, orderId.ToString(), await Body(http), ct)));
        billing.MapGet("/orders/{orderId:guid}/invoice", async (Guid organizationId, Guid orderId, BillingService service, CancellationToken ct) => Results.File(await service.InvoiceAsync(organizationId, orderId.ToString(), ct), "application/pdf", "Dine-invoice.pdf"));
        app.MapGet("/dine/v1/public/billing/prices", async (BillingService service, CancellationToken ct) => Json(await service.PricesAsync(ct)));
        app.MapPost("/dine/v1/billing/webhook", Webhook);
    }
    private static async Task<IResult> Webhook(HttpContext http, PolarOptions options, BillingService service, DineDbContext db, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(options.WebhookSecret))
        {
            throw PolarOptions.Unconfigured();
        }
        if (http.Request.Headers["webhook-id"].Count != 1 || http.Request.Headers["webhook-timestamp"].Count != 1 || http.Request.Headers["webhook-signature"].Count != 1)
        {
            throw new DineFault(403, "access_denied");
        }
        using var stream = new MemoryStream();
        byte[] buffer = new byte[16384];
        int count;
        while ((count = await http.Request.Body.ReadAsync(buffer, ct)) > 0)
        {
            if (stream.Length + count > 1024 * 1024)
            {
                throw new DineFault(413, "payload_too_large");
            }
            await stream.WriteAsync(buffer.AsMemory(0, count), ct);
        }
        byte[] bytes = stream.ToArray();
        if (!PolarWebhook.Verify(options.WebhookSecret, http.Request.Headers["webhook-id"].ToString(), http.Request.Headers["webhook-timestamp"].ToString(), http.Request.Headers["webhook-signature"].ToString(), bytes, DateTimeOffset.UtcNow))
        {
            throw new DineFault(403, "access_denied");
        }
        // Only verified deliveries enter the operator history; raw body and headers are never stored.
        var delivery = new OperationEventRow { OrganizationId = Guid.Empty, Operation = "billing_webhook", Code = "processing" };
        db.Events.Add(delivery);
        await db.SaveChangesAsync(ct);
        try
        {
            JsonObject payload;
            try
            {
                payload = JsonNode.Parse(bytes, documentOptions: new()
                {
                    MaxDepth = 32
                }) as JsonObject ?? throw JsonData.Invalid();
            }
            catch (JsonException) { throw JsonData.Invalid(); }
            if (!JsonData.Text(payload, "type").StartsWith("subscription.", StringComparison.Ordinal))
            {
                delivery.Code = "ignored";
                await db.SaveChangesAsync(ct);
                return Results.StatusCode(202);
            }
            _ = JsonData.Stamp(payload, "timestamp");
            bool applied = await service.SyncAsync(PolarClient.Id(JsonData.Text(JsonData.Obj(payload["data"]), "id")), ct);
            delivery.Code = applied ? "processed" : "no_change";
            await db.SaveChangesAsync(ct);
            return Json(new JsonObject { ["received"] = true });
        }
        catch
        {
            using var cleanup = new CancellationTokenSource(TimeSpan.FromSeconds(3));
            // Use a fresh context because the provider operation may have rolled back its transaction.
            db.ChangeTracker.Clear();
            await db.Events.Where(x => x.Id == delivery.Id).ExecuteUpdateAsync(update => update.SetProperty(x => x.Code, "failed"), cleanup.Token);
            throw;
        }
    }
}
