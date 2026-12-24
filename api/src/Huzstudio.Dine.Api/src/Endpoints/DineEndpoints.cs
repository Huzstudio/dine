using System.Security.Claims;
using System.Text.Json;
using Huzstudio.AspNetCore;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using OpenIddict.Abstractions;
namespace Huzstudio.Dine;

public static class DineEndpoints
{
    private static IResult Json(JsonNode? node) => HuzstudioApiResults.Json(JsonData.Wire(node));
    private static async Task<JsonObject> Body(HttpContext context)
    {
        int limit = context.Request.Path.Value?.EndsWith("/assets", StringComparison.Ordinal) == true ? 8 * 1024 * 1024 : context.Request.Path.Value?.Contains("/archives/", StringComparison.Ordinal) == true || context.Request.Path.Value?.EndsWith("/archive", StringComparison.Ordinal) == true ? 2 * 1024 * 1024 : context.Request.Path.Value?.EndsWith("/experience", StringComparison.Ordinal) == true ? 600 * 1024 : 1024 * 1024;
        if (!context.Request.HasJsonContentType())
        {
            throw new DineFault(415, "unsupported_media_type");
        }
        using var bytes = new MemoryStream();
        var buffer = new byte[81920];
        int read;
        while ((read = await context.Request.Body.ReadAsync(buffer, context.RequestAborted)) > 0)
        {
            if (bytes.Length + read > limit)
            {
                throw new DineFault(413, "payload_too_large");
            }
            await bytes.WriteAsync(buffer.AsMemory(0, read), context.RequestAborted);
        }
        try
        {
            return JsonData.Obj(JsonData.Wire(JsonNode.Parse(bytes.ToArray()), true));
        }
        catch (JsonException) { throw new DineFault(400, "invalid_request"); }
    }
    private static string Subject(HttpContext context) => context.User.FindFirstValue(OpenIddictConstants.Claims.Subject) ?? throw new DineFault(401, "authentication_required");
    private static JsonObject Data(JsonObject input) => input["data"] is JsonObject data ? data : JsonData.Pick(input, input.Select(row => row.Key).Where(key => key is not ("expected_updated_at" or "expected_stamp" or "expected_revision")).ToArray());
    private static string Expected(JsonObject input, HttpContext context) => JsonData.Text(input, "expected_updated_at", JsonData.Text(input, "expected_stamp", context.Request.Headers.IfMatch.ToString().Trim('"')));
    private static int Number(HttpContext context, string key, int fallback) => context.Request.Query.TryGetValue(key, out var value) ? int.TryParse(value, out int number) ? number : throw JsonData.Invalid() : fallback;
    private static string Query(HttpContext context, string key, string fallback = "") => context.Request.Query[key].FirstOrDefault() ?? fallback;
    public static void MapDine(this WebApplication app)
    {
        var secured = app.MapGroup("/dine/v1").RequireAuthorization("Dine");
        secured.MapGet("/session", async (HttpContext http, PlatformClient platform, CancellationToken ct, ILoggerFactory loggerFactory) =>
        {
            var logger = loggerFactory.CreateLogger("Huzstudio.Dine.Session");
            string subject = Subject(http);
            try
            {
                var organizations = await platform.OrganizationsAsync(subject, ct);
                var source = organizations["items"] as JsonArray ?? new();
                var items = new JsonArray(source.Select(node =>
                {
                    var item = JsonData.Obj(node);
                    return (JsonNode)new JsonObject
                    {
                        ["id"] = JsonData.Text(item, "organizationId"),
                        ["name"] = JsonData.Text(item, "name"),
                        ["role"] = JsonData.Text(item, "role")
                    };
                }).ToArray());
                return Json(new JsonObject
                {
                    ["user"] = new JsonObject
                    {
                        ["id"] = subject,
                        ["verified"] = true,
                        ["email_confirmed"] = true,
                        ["app_metadata"] = new JsonObject(),
                        ["user_metadata"] = new JsonObject()
                    },
                    ["organizations"] = items.DeepClone(),
                    ["selected_organization_id"] = items.FirstOrDefault()?["id"]?.GetValue<string>()
                });
            }
            catch (Exception error) when (error is not OperationCanceledException)
            {
                logger.LogError("Dine session lookup failed with {FailureType}", error.GetType().Name);
                throw;
            }
        });
        secured.MapGet("/organizations", async (HttpContext http, PlatformClient platform, CancellationToken ct) => Json(await platform.OrganizationsAsync(Subject(http), ct)));
        secured.MapPost("/organizations", async (HttpContext http, PlatformClient platform, CancellationToken ct) => { var body = await Body(http); JsonData.Keys(body, "name", "request_id"); return Json(await platform.SendAsync(HttpMethod.Post, "/internal/products/v1/dine/organizations", new() { ["subject"] = Subject(http), ["name"] = JsonData.Name(body), ["requestId"] = JsonData.Id(body, "request_id").ToString() }, ct)); });
        var org = secured.MapGroup("/organizations/{organizationId:guid}").AddEndpointFilter<DineAccessFilter>();
        MapOrganization(org);
        var publicApi = app.MapGroup("/dine/v1/public");
        publicApi.MapPost("/contact", async (HttpContext http, DineDbContext db, CancellationToken ct) =>
        {
            var data = await Body(http);
            JsonData.Keys(data, "id", "name", "email", "business", "topic", "message", "captcha_token");
            string email = JsonData.Text(data, "email"), topic = JsonData.Text(data, "topic"), message = JsonData.Text(data, "message").Trim();
            if (email.Length > 254 || !System.Net.Mail.MailAddress.TryCreate(email, out var address) || address.Address != email || message.Length < 10 || message.Length > 3000 || !new[] { "Ürün hakkında", "Kurulum ve menü yönetimi", "Üyelik ve planlar", "Gizlilik başvurusu", "Güvenlik bildirimi", "Erişilebilirlik geri bildirimi" }.Contains(topic, StringComparer.Ordinal))
            {
                throw JsonData.Invalid();
            }
            Guid id = JsonData.Id(data, "id");
            if (!await db.Contacts.AnyAsync(c => c.Id == id, ct))
            {
                db.Contacts.Add(new()
                {
                    Id = id,
                    Name = JsonData.Name(data, "name", 100),
                    Email = email,
                    Business = JsonData.Limited(data, "business", 160).Trim(),
                    Topic = topic,
                    Message = message
                });
                try
                {
                    await db.SaveChangesAsync(ct);
                }
                catch (DbUpdateException error) when (error.InnerException is Npgsql.PostgresException { SqlState: Npgsql.PostgresErrorCodes.UniqueViolation }) { db.ChangeTracker.Clear(); }
            }
            return Results.NoContent();
        }).RequireHuzstudioTurnstile("contact");
        publicApi.MapGet("/sites/{hostname}", async (string hostname, PublicService service, CancellationToken ct) => { var site = await service.SiteAsync(hostname, ct); return site is null ? Results.NotFound() : Json(site); });
        publicApi.MapGet("/restaurants/{restaurantId:guid}/menus", async (Guid restaurantId, Guid? menuId, PublicService service, CancellationToken ct) => Json(await service.MenusAsync(restaurantId, menuId, ct)));
        publicApi.MapGet("/qr/{identity}", async (string identity, PublicService service, CancellationToken ct) => { var result = await service.QrAsync(identity, ct); return result is null ? Results.NotFound() : Json(result); });
        publicApi.MapGet("/media", async (Guid ownerId, string key, MediaService service, CancellationToken ct) => Results.Bytes(await service.ReadAsync(ownerId, key, true, ct), "image/webp"));
    }
    internal static void MapOrganization(RouteGroupBuilder org)
    {
        org.MapGet("/workspace", async (Guid organizationId, WorkspaceService service, CancellationToken ct) => Json(await service.ReadAsync(organizationId, ct)));
        org.MapPost("/workspace", async (Guid organizationId, WorkspaceService service, CancellationToken ct) => Json(await service.InitializeAsync(organizationId, ct)));
        org.MapPut("/workspace", async (Guid organizationId, HttpContext http, WorkspaceService service, CancellationToken ct) => Json(await service.SaveAsync(organizationId, await Body(http), ct)));
        org.MapGet("/summary", async (Guid organizationId, WorkspaceService service, CancellationToken ct) => Json(await service.SummaryAsync(organizationId, ct)));
        org.MapGet("/menus", async (Guid organizationId, HttpContext http, MenuService service, CancellationToken ct) => Json(await service.ListAsync(organizationId, Number(http, "page", 1), Number(http, "pageSize", 20), Query(http, "query"), Query(http, "status", "all"), ct)));
        org.MapPost("/menus", async (Guid organizationId, HttpContext http, MenuService service, CancellationToken ct) => { var input = await Body(http); var created = await service.CreateAsync(organizationId, Data(input), ct); return new CreatedResource($"/dine/v1/organizations/{organizationId}/menus/{JsonData.Text(created, "id")}", created); });
        org.MapGet("/menus/{menuId:guid}", async (Guid organizationId, Guid menuId, MenuService service, CancellationToken ct) => Json(MenuService.MenuView(await service.MenuAsync(organizationId, menuId, ct))));
        org.MapPut("/menus/{menuId:guid}", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var input = await Body(http); return Json(await service.SaveMenuAsync(organizationId, menuId, Data(input), Expected(input, http), ct)); });
        org.MapDelete("/menus/{menuId:guid}", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var input = http.Request.ContentLength > 0 ? await Body(http) : new JsonObject(); return Json(await service.DeleteAsync(organizationId, menuId, "menu", menuId, Expected(input, http), ct)); });
        org.MapGet("/menus/{menuId:guid}/categories", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var row = await service.MenuAsync(organizationId, menuId, ct); return Json(NodePage(MenuTree.Categories(JsonData.Object(row.Draft)), http, "category")); });
        org.MapPost("/menus/{menuId:guid}/categories", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var created = await service.SaveCategoryAsync(organizationId, menuId, null, Data(await Body(http)), null, ct); return new CreatedResource($"/dine/v1/organizations/{organizationId}/menus/{menuId}/categories/{JsonData.Text(created, "id")}", created); });
        org.MapGet("/menus/{menuId:guid}/categories/{categoryId:guid}", async (Guid organizationId, Guid menuId, Guid categoryId, MenuService service, CancellationToken ct) => { var row = await service.MenuAsync(organizationId, menuId, ct); return Json(CategoryView(MenuTree.Category(JsonData.Object(row.Draft), categoryId))); });
        org.MapPut("/menus/{menuId:guid}/categories/{categoryId:guid}", async (Guid organizationId, Guid menuId, Guid categoryId, HttpContext http, MenuService service, CancellationToken ct) => { var input = await Body(http); return Json(await service.SaveCategoryAsync(organizationId, menuId, categoryId, Data(input), Expected(input, http), ct)); });
        org.MapDelete("/menus/{menuId:guid}/categories/{categoryId:guid}", async (Guid organizationId, Guid menuId, Guid categoryId, HttpContext http, MenuService service, CancellationToken ct) => { var input = http.Request.ContentLength > 0 ? await Body(http) : new JsonObject(); return Json(await service.DeleteAsync(organizationId, menuId, "category", categoryId, Expected(input, http), ct)); });
        org.MapGet("/menus/{menuId:guid}/products", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var tree = JsonData.Object((await service.MenuAsync(organizationId, menuId, ct)).Draft); string category = Query(http, "categoryId"); var products = category.Length == 0 ? new JsonArray(MenuTree.Products(tree).Select(node => (JsonNode)node.DeepClone()).ToArray()) : JsonData.Array(MenuTree.Category(tree, Guid.TryParse(category, out var id) ? id : throw JsonData.Invalid())["products"]); return Json(NodePage(products, http, "product")); });
        org.MapPost("/menus/{menuId:guid}/products", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var created = await service.SaveProductAsync(organizationId, menuId, null, Data(await Body(http)), null, ct, http.Items["DineSupportActor"] is null); return new CreatedResource($"/dine/v1/organizations/{organizationId}/menus/{menuId}/products/{JsonData.Text(created, "id")}", created); });
        org.MapGet("/menus/{menuId:guid}/products/{productId:guid}", async (Guid organizationId, Guid menuId, Guid productId, MenuService service, CancellationToken ct) => Json(MenuTree.Product(JsonData.Object((await service.MenuAsync(organizationId, menuId, ct)).Draft), productId).DeepClone()));
        org.MapPut("/menus/{menuId:guid}/products/{productId:guid}", async (Guid organizationId, Guid menuId, Guid productId, HttpContext http, MenuService service, CancellationToken ct) => { var input = await Body(http); return Json(await service.SaveProductAsync(organizationId, menuId, productId, Data(input), Expected(input, http), ct, http.Items["DineSupportActor"] is null)); });
        org.MapDelete("/menus/{menuId:guid}/products/{productId:guid}", async (Guid organizationId, Guid menuId, Guid productId, HttpContext http, MenuService service, CancellationToken ct) => { var input = http.Request.ContentLength > 0 ? await Body(http) : new JsonObject(); return Json(await service.DeleteAsync(organizationId, menuId, "product", productId, Expected(input, http), ct)); });
        org.MapGet("/products/{productId:guid}/options", async (Guid organizationId, Guid productId, MenuService service, CancellationToken ct) => { var row = await service.FindContainerAsync(organizationId, productId, false, ct); return Json(JsonData.Clone(MenuTree.Product(JsonData.Object(row.Draft), productId)["option_groups"])); });
        org.MapGet("/menus/{menuId:guid}/draft", async (Guid organizationId, Guid menuId, MenuService service, CancellationToken ct) => Json(await service.DraftAsync(organizationId, menuId, ct)));
        org.MapGet("/menus/{menuId:guid}/experience", async (Guid organizationId, Guid menuId, MenuService service, CancellationToken ct) => { var row = await service.MenuAsync(organizationId, menuId, ct); return Json(new JsonObject { ["experience"] = JsonData.Clone(JsonData.Object(row.Draft)["experience"]), ["updated_at"] = JsonData.Time(row.UpdatedAt) }); });
        org.MapPut("/menus/{menuId:guid}/experience", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var input = await Body(http); return Json(await service.SaveExperienceAsync(organizationId, menuId, JsonData.Obj(input["experience"] ?? input["value"] ?? input["data"]), Expected(input, http), ct)); });
        org.MapPost("/menus/{menuId:guid}/publication", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => { var input = await Body(http); return Json(await service.ChangePublicationAsync(organizationId, menuId, JsonData.Text(input, "operation"), JsonData.Text(input, "expected_source_token", JsonData.Text(input, "source_token")), JsonData.Int(input, "expected_revision", JsonData.Int(input, "revision")), ct)); });
        org.MapGet("/publications", async (Guid organizationId, HttpContext http, DineDbContext db, CancellationToken ct) => { string[] ids = Query(http, "menuIds").Split(',', StringSplitOptions.RemoveEmptyEntries); if (ids.Length > 100 || ids.Any(id => !Guid.TryParse(id, out _))) { throw JsonData.Invalid(); } var rows = await db.Publications.AsNoTracking().Where(p => p.OrganizationId == organizationId && (ids.Length == 0 || ids.Contains(p.MenuId.ToString()))).Take(100).ToArrayAsync(ct); return Json(new JsonArray(rows.Select(p => (JsonNode)MenuService.Publication(p)).ToArray())); });
        org.MapPost("/menus/{menuId:guid}/duplicate", async (Guid organizationId, Guid menuId, MenuService service, CancellationToken ct) => Json(await service.DuplicateAsync(organizationId, menuId, null, ct)));
        org.MapPost("/menus/{menuId:guid}/products/{productId:guid}/duplicate", async (Guid organizationId, Guid menuId, Guid productId, MenuService service, CancellationToken ct) => Json(await service.DuplicateAsync(organizationId, menuId, productId, ct)));
        org.MapPost("/menus/{menuId:guid}/reorder", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => Json(await service.ReorderAsync(organizationId, menuId, await Body(http), ct)));
        org.MapPost("/menus/{menuId:guid}/bulk-products", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => Json(await service.BulkAsync(organizationId, menuId, await Body(http), ct)));
        org.MapPost("/menus/{menuId:guid}/shift", async (Guid organizationId, Guid menuId, HttpContext http, MenuService service, CancellationToken ct) => Json(await service.ShiftAsync(organizationId, menuId, await Body(http), ct)));
        org.MapGet("/menus/{menuId:guid}/archive", async (Guid organizationId, Guid menuId, MenuService service, CancellationToken ct) => { var row = await service.MenuAsync(organizationId, menuId, ct); return Json(MenuTree.Archive(JsonData.Object(row.Draft), menuId)); });
        org.MapPost("/archive", async (Guid organizationId, HttpContext http, MenuService service, CancellationToken ct) => Json(await service.ImportAsync(organizationId, await Body(http), null, ct)));
        org.MapPost("/archives/import", async (Guid organizationId, HttpContext http, MenuService service, CancellationToken ct) => Json(await service.ImportAsync(organizationId, await Body(http), null, ct)));
        org.MapPost("/backups", async (Guid organizationId, HttpContext http, MenuService service, CancellationToken ct) => Json(await service.BackupAsync(organizationId, JsonData.Id(await Body(http), "target_menu"), ct)));
        org.MapGet("/backups/{backupId:guid}", async (Guid organizationId, Guid backupId, DineDbContext db, CancellationToken ct) => { var backup = await db.Backups.AsNoTracking().SingleOrDefaultAsync(b => b.OrganizationId == organizationId && b.Id == backupId, ct) ?? throw JsonData.Missing(); return Json(JsonData.Object(backup.Payload)); });
        org.MapPost("/archives/validate-images", async (Guid organizationId, HttpContext http, MenuService service, DineDbContext db, CancellationToken ct) => { var input = await Body(http); var archive = JsonData.Obj(input["payload"] ?? input); var ws = await service.WorkspaceAsync(organizationId, ct); var keys = JsonData.Array(archive["categories"]).SelectMany(node => JsonData.Array(JsonData.Obj(node)["products"])).Select(node => JsonData.Text(JsonData.Obj(node), "image_key")).Where(key => key.Length > 0).Distinct().ToArray(); if (keys.Length > 2000) { throw JsonData.Invalid(); } var valid = await db.Assets.Where(a => a.OrganizationId == organizationId && a.RestaurantId == ws.Id && a.Kind == "product" && a.ClaimedAt == null && keys.Contains(a.Key)).Select(a => a.Key).ToArrayAsync(ct); return HuzstudioApiResults.Json(keys.Except(valid).ToArray()); });
        org.MapPost("/archives/preview", async (Guid organizationId, MenuService service, DineDbContext db, CancellationToken ct) => { await using var tx = await db.Database.BeginTransactionAsync(ct); var ws = await service.WorkspaceAsync(organizationId, ct, true); if (!WorkspaceData.Paid(JsonData.Object(ws.Settings))) { throw new DineFault(409, "dine.paid_feature"); } var since = DateTimeOffset.UtcNow.AddMinutes(-1); if (await db.Events.CountAsync(e => e.OrganizationId == organizationId && e.Operation == "preview" && e.CreatedAt > since, ct) >= 10) { throw new DineFault(429, "rate_limit_exceeded"); } db.Events.Add(new() { OrganizationId = organizationId, Operation = "preview" }); await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return Results.NoContent(); });
        org.MapPost("/menus/{menuId:guid}/backups", async (Guid organizationId, Guid menuId, MenuService service, CancellationToken ct) => Json(await service.BackupAsync(organizationId, menuId, ct)));
        org.MapGet("/backups", async (Guid organizationId, HttpContext http, DineDbContext db, CancellationToken ct) => { int page = Number(http, "page", 1), size = Number(http, "pageSize", 20); if (page < 1 || page > 100000 || size < 1 || size > 100) { throw JsonData.Invalid(); } var query = db.Backups.AsNoTracking().Where(b => b.OrganizationId == organizationId); int count = await query.CountAsync(ct); var rows = await query.OrderByDescending(b => b.CreatedAt).ThenByDescending(b => b.Id).Skip((page - 1) * size).Take(size).Select(b => new { b.Id, b.RestaurantId, b.SourceMenu, b.Name, b.Reason, b.CreatedAt, b.RestoredAt }).ToArrayAsync(ct); return HuzstudioApiResults.Json(new { items = rows, count, page, pageSize = size }); });
        org.MapPost("/backups/{backupId:guid}/restore", async (Guid organizationId, Guid backupId, MenuService service, CancellationToken ct) => Json(await service.ImportAsync(organizationId, new(), backupId, ct)));
        org.MapGet("/operation-events", async (Guid organizationId, DineDbContext db, CancellationToken ct) => { var rows = await db.Events.AsNoTracking().Where(e => e.OrganizationId == organizationId).OrderByDescending(e => e.CreatedAt).ThenByDescending(e => e.Id).Take(100).ToArrayAsync(ct); return HuzstudioApiResults.Json(rows); });
        org.MapPost("/operation-events", async (Guid organizationId, HttpContext http, DineDbContext db, CancellationToken ct) => { var body = await Body(http); string code = JsonData.Text(body, "error_code"); if (!new[] { "conflict", "invalid", "failure", "limit", "validation_failed" }.Contains(code)) { code = "failure"; } db.Events.Add(new() { OrganizationId = organizationId, Operation = "error", Code = code }); await db.SaveChangesAsync(ct); return Results.NoContent(); });
        org.MapGet("/usage", async (Guid organizationId, HttpContext http, MenuService service, DineDbContext db, CancellationToken ct) =>
        {
            string kind = Query(http, "kind");
            var workspace = await service.WorkspaceAsync(organizationId, ct);
            var settings = JsonData.Object(workspace.Settings);
            bool paid = WorkspaceData.Paid(settings);
            if (kind == "menus")
            {
                return Json(new JsonObject { ["used"] = await db.Menus.CountAsync(m => m.OrganizationId == organizationId, ct), ["limit"] = LegacyTenantEntitlements.MenuLimit(settings, paid ? 50 : 1) });
            }
            if (kind == "categories")
            {
                var row = await service.MenuAsync(organizationId, Guid.TryParse(Query(http, "parentId"), out var id) ? id : throw JsonData.Invalid(), ct);
                return Json(new JsonObject { ["used"] = row.CategoryCount, ["limit"] = LegacyTenantEntitlements.CategoryLimit(settings, row.Id.ToString(), paid ? 100 : 6) });
            }
            if (kind == "products")
            {
                Guid category = Guid.TryParse(Query(http, "parentId"), out var id) ? id : throw JsonData.Invalid();
                var row = await service.FindContainerAsync(organizationId, category, true, ct);
                return Json(new JsonObject { ["used"] = JsonData.Array(MenuTree.Category(JsonData.Object(row.Draft), category)["products"]).Count, ["limit"] = LegacyTenantEntitlements.ProductLimit(settings, category.ToString(), paid ? 200 : 10) });
            }
            if (kind.Length > 0)
                throw JsonData.Invalid();
            var rows = await db.Menus.AsNoTracking().Where(m => m.OrganizationId == organizationId).ToArrayAsync(ct);
            int maxCategories = rows.Select(m => m.CategoryCount).DefaultIfEmpty(0).Max();
            int maxCategoryLimit = rows.Select(m => LegacyTenantEntitlements.CategoryLimit(settings, m.Id.ToString(), paid ? 100 : 6)).DefaultIfEmpty(paid ? 100 : 6).Max();
            var categories = rows.SelectMany(m => MenuTree.Categories(JsonData.Object(m.Draft)).Select(category => (Menu: m.Id, Category: JsonData.Obj(category)))).ToArray();
            int maxProducts = categories.Select(item => JsonData.Array(item.Category["products"]).Count).DefaultIfEmpty(0).Max();
            int maxProductLimit = categories.Select(item => LegacyTenantEntitlements.ProductLimit(settings, JsonData.Text(item.Category, "id"), paid ? 200 : 10)).DefaultIfEmpty(paid ? 200 : 10).Max();
            return Json(new JsonObject { ["max_categories"] = maxCategories, ["limit_categories"] = maxCategoryLimit, ["max_products"] = maxProducts, ["limit_products"] = maxProductLimit });
        });
        org.MapGet("/domains", async (Guid organizationId, WorkspaceService service, CancellationToken ct) => Json(await service.DomainAsync(organizationId, ct)));
        org.MapGet("/domains/availability", async (Guid organizationId, HttpContext http, WorkspaceService service, CancellationToken ct) => Json(await service.AvailabilityAsync(organizationId, Query(http, "subdomain"), ct)));
        org.MapPost("/domains", async (Guid organizationId, HttpContext http, WorkspaceService service, CancellationToken ct) => Json(await service.SaveDomainAsync(organizationId, await Body(http), ct)));
        org.MapPut("/domains", async (Guid organizationId, HttpContext http, WorkspaceService service, CancellationToken ct) => Json(await service.SaveDomainAsync(organizationId, await Body(http), ct)));
        org.MapGet("/domains/setup", async (Guid organizationId, WorkspaceService service, CancellationToken ct) => Json(await service.SetupAsync(organizationId, ct)));
        org.MapPost("/domains/verify", async (Guid organizationId, HttpContext http, WorkspaceService service, CancellationToken ct) => Json(await service.VerifyAsync(organizationId, JsonData.Bool(await Body(http), "prepare"), ct)));
        org.MapPost("/domains/activate", async (Guid organizationId, WorkspaceService service, CancellationToken ct) => Json(await service.ActivateAsync(organizationId, ct)));
        org.MapPost("/assets", async (Guid organizationId, HttpContext http, MediaService service, CancellationToken ct) => Json(await service.UploadAsync(organizationId, await Body(http), ct)));
        org.MapGet("/assets/info", async (Guid organizationId, HttpContext http, MediaService service, CancellationToken ct) => { var asset = await service.OwnedAsync(organizationId, Query(http, "key"), ct); return HuzstudioApiResults.Json(new { asset.Key, asset.Size, contentType = "image/webp", asset.Kind }); });
        org.MapGet("/assets/preview", async (Guid organizationId, HttpContext http, MediaService service, CancellationToken ct) => Results.Bytes(await service.ReadAsync(organizationId, Query(http, "key"), false, ct), "image/webp"));
        org.MapGet("/assets/content", async (Guid organizationId, HttpContext http, MediaService service, CancellationToken ct) => Results.Bytes(await service.ReadAsync(organizationId, Query(http, "key"), false, ct), "image/webp"));
        org.MapPost("/assets/unused", async (Guid organizationId, MediaService service, CancellationToken ct) => Json(await service.UnusedAsync(organizationId, ct)));
        org.MapGet("/assets/unused", async (Guid organizationId, MediaService service, CancellationToken ct) => Json(await service.UnusedAsync(organizationId, ct)));
        org.MapPost("/assets/unused/cleanup", async (Guid organizationId, HttpContext http, MediaService service, CancellationToken ct) => Json(await service.CleanupAsync(organizationId, await Body(http), ct)));
        org.MapGet("/membership", async (Guid organizationId, WorkspaceService service, CancellationToken ct) => { var workspace = await service.ReadAsync(organizationId, ct); return Json(workspace["dine_subscription"]); });
    }
    private static JsonObject CategoryView(JsonObject category)
    {
        var result = JsonData.Pick(category, "id", "name", "description", "is_visible", "sort_order", "created_at", "updated_at");
        result["product_count"] = JsonData.Array(category["products"]).Count;
        return result;
    }
    private static JsonObject NodePage(JsonArray array, HttpContext http, string kind)
    {
        int page = Number(http, "page", 1), size = Number(http, "pageSize", 20);
        string query = Query(http, "query"), status = Query(http, "status", "all");
        if (page < 1 || page > 100000 || size < 1 || size > 100 || query.Length > 160 || status is not ("all" or "active" or "inactive"))
        {
            throw JsonData.Invalid();
        }
        var filtered = MenuTree.Ordered(array).Where(node => JsonData.Text(node, "name").Contains(query, StringComparison.OrdinalIgnoreCase) && (status == "all" || JsonData.Bool(node, "is_visible", true) == (status == "active"))).ToArray();
        return MenuService.Page(filtered.Skip((page - 1) * size).Take(size).Select(node => (JsonNode)(kind == "category" ? CategoryView(node) : node.DeepClone())), filtered.Length, page, size);
    }
}
