using System.Security.Cryptography;
using System.Text.Json.Nodes;
using Huzstudio.AspNetCore;
using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public static class DineSupportEndpoints
{
    public static void MapDineSupport(this WebApplication app)
    {
        var group = app.MapGroup("/internal/admin/v1/dine/support/{organizationId:guid}");
        group.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            var ct = http.RequestAborted;
            http.Response.Headers.CacheControl = "no-store";
            if (http.Request.QueryString.ToString().Length > 8192)
                return Results.BadRequest();
            using var buffer = new MemoryStream();
            byte[] chunk = new byte[8192];
            int count;
            int limit = http.Request.Path.Value!.EndsWith("/assets", StringComparison.Ordinal) ? 8 * 1024 * 1024 : 2 * 1024 * 1024;
            while ((count = await http.Request.Body.ReadAsync(chunk, ct)) > 0)
            {
                if (buffer.Length + count > limit)
                    return Results.StatusCode(413);
                await buffer.WriteAsync(chunk.AsMemory(0, count), ct);
            }
            byte[] bytes = buffer.ToArray();
            string? actor = DineSupportSecurity.Actor(http.Request, bytes, http.RequestServices.GetRequiredService<IConfiguration>());
            if (actor is null)
                return Results.Unauthorized();
            http.Items["DineSupportActor"] = actor;
            http.Request.Body = new MemoryStream(bytes);
            if (http.Request.Method == "GET")
                return await next(context);
            if (!Guid.TryParse(http.Request.Headers["X-Dine-Command"], out Guid command) || command == Guid.Empty)
                return Results.BadRequest();
            string reason;
            try
            {
                reason = System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(http.Request.Headers["X-Dine-Reason"].ToString())).Trim();
            }
            catch (FormatException) { return Results.BadRequest(); }
            if (reason.Length < 5 || reason.Length > 500 || reason.Any(char.IsControl))
                return Results.BadRequest();
            var db = http.RequestServices.GetRequiredService<DineDbContext>();
            Guid org = Guid.Parse(http.Request.RouteValues["organizationId"]!.ToString()!);
            string operation = http.Request.Method + " " + http.Request.Path;
            string fingerprint = Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(operation + "\n" + reason + "\n" + Convert.ToBase64String(bytes))));
            int reserved = await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO \"DineSupportCommand\" (\"Id\",\"OrganizationId\",\"Actor\",\"Operation\",\"Fingerprint\",\"Reason\",\"Status\",\"CreatedAt\") VALUES ({command},{org},{actor},{operation},{fingerprint},{reason},'pending',{DateTimeOffset.UtcNow}) ON CONFLICT (\"Id\") DO NOTHING", ct);
            if (reserved == 0)
            {
                var previous = await db.Set<DineSupportCommand>().AsNoTracking().SingleAsync(x => x.Id == command, ct);
                return previous.OrganizationId == org && previous.Actor == actor && previous.Fingerprint == fingerprint && previous.Status == "completed"
                    ? HuzstudioApiResults.Json(new
                    {
                        commandId = command,
                        replayed = true
                    }) : Results.Conflict();
            }
            string status = "unknown";
            int? code = null;
            try
            {
                var result = await next(context);
                code = result is IStatusCodeHttpResult value ? value.StatusCode ?? 200 : 200;
                status = code >= 400 ? "rejected" : "completed";
                return result;
            }
            catch (DineFault fault) { code = fault.Status; status = fault.Status >= 500 ? "unknown" : "rejected"; throw; }
            finally
            {
                using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(3));
                // Keep intent durable even if the browser disconnects or a provider outcome is unknown.
                await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE \"DineSupportCommand\" SET \"Status\"={status},\"HttpStatus\"={code} WHERE \"Id\"={command}", timeout.Token);
            }
        });
        DineEndpoints.MapOrganization(group);
        group.MapGet("/menus/{menuId:guid}/editor", async (Guid organizationId, Guid menuId, MenuService menus, DineDbContext db, CancellationToken ct) =>
        {
            var row = await menus.MenuAsync(organizationId, menuId, ct);
            var draft = await menus.DraftAsync(organizationId, menuId, ct);
            draft["tree"] = JsonData.Object(row.Draft);
            var published = await db.Publications.AsNoTracking().SingleOrDefaultAsync(x => x.OrganizationId == organizationId && x.MenuId == menuId, ct);
            draft["publishedSnapshot"] = published is null ? null : JsonData.Object(published.Snapshot);
            return HuzstudioApiResults.Json(draft);
        });
        group.MapGet("/analytics", async (Guid organizationId, DineDbContext db, CancellationToken ct) =>
        {
            var now = DateTimeOffset.UtcNow;
            var business = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(x => x.OrganizationId == organizationId, ct);
            if (business is null)
                return Results.NotFound();
            var visits = db.Set<MenuVisitRow>().AsNoTracking().Where(x => x.RestaurantId == business.Id && x.CreatedAt >= now.AddDays(-30) && x.CreatedAt <= now);
            var since = now.AddDays(-30);
            var daily = await db.Database.SqlQuery<DineDailyVisits>($"SELECT (\"CreatedAt\" AT TIME ZONE 'Europe/Istanbul')::date AS \"Day\", count(*) AS \"Visits\", count(DISTINCT \"Visitor\") AS \"Visitors\" FROM \"MenuVisits\" WHERE \"RestaurantId\"={business.Id} AND \"CreatedAt\">={since} AND \"CreatedAt\"<={now} GROUP BY 1 ORDER BY 1").ToArrayAsync(ct);
            var devices = await visits.GroupBy(x => x.Device).Select(g => new { device = g.Key, visits = g.Count() }).ToArrayAsync(ct);
            return HuzstudioApiResults.Json(new
            {
                daily,
                devices,
                visitors = await visits.Select(x => x.Visitor).Distinct().CountAsync(ct),
                lastWeek = await visits.CountAsync(x => x.CreatedAt >= now.AddDays(-7), ct),
                previousWeek = await visits.CountAsync(x => x.CreatedAt >= now.AddDays(-14) && x.CreatedAt < now.AddDays(-7), ct)
            });
        });
        group.MapGet("/support-history", async (Guid organizationId, DineDbContext db, CancellationToken ct) =>
            HuzstudioApiResults.Json(await db.Set<DineSupportCommand>().AsNoTracking().Where(x => x.OrganizationId == organizationId).OrderByDescending(x => x.CreatedAt).Take(100).ToArrayAsync(ct)));
        group.MapGet("/support-notes", async (Guid organizationId, DineDbContext db, CancellationToken ct) =>
            HuzstudioApiResults.Json(await db.Set<DineSupportNote>().AsNoTracking().Where(x => x.OrganizationId == organizationId).OrderByDescending(x => x.CreatedAt).Take(100).ToArrayAsync(ct)));
        group.MapPost("/support-notes", async (Guid organizationId, HttpContext http, DineDbContext db, CancellationToken ct) =>
        {
            if (!await db.Workspaces.AnyAsync(x => x.OrganizationId == organizationId, ct))
                return Results.NotFound();
            var input = await http.Request.ReadFromJsonAsync<JsonObject>(ct) ?? throw JsonData.Invalid();
            JsonData.Keys(input, "text");
            string text = JsonData.Name(input, "text", 2000);
            var note = new DineSupportNote { OrganizationId = organizationId, Actor = (string)http.Items["DineSupportActor"]!, Text = text };
            db.Add(note);
            await db.SaveChangesAsync(ct);
            return HuzstudioApiResults.Json(new
            {
                note.Id
            });
        });
        group.MapPut("/support-notes/{noteId:guid}", async (Guid organizationId, Guid noteId, HttpContext http, DineDbContext db, CancellationToken ct) =>
        {
            var note = await db.Set<DineSupportNote>().SingleOrDefaultAsync(x => x.OrganizationId == organizationId && x.Id == noteId, ct);
            if (note is null)
                return Results.NotFound();
            var input = await http.Request.ReadFromJsonAsync<JsonObject>(ct) ?? throw JsonData.Invalid();
            JsonData.Keys(input, "version", "resolved");
            if (JsonData.Text(input, "version") != note.Version.ToString())
                return Results.StatusCode(412);
            note.Resolved = JsonData.Bool(input, "resolved");
            note.Version = Guid.NewGuid();
            await db.SaveChangesAsync(ct);
            return HuzstudioApiResults.Json(new
            {
                note.Id
            });
        });
        group.MapGet("/assets", async (Guid organizationId, int? page, string? kind, DineDbContext db, CancellationToken ct) =>
        {
            int number = page ?? 1;
            if (number < 1 || number > 100000)
                return Results.BadRequest();
            return HuzstudioApiResults.Json(new
            {
                items = await db.Assets.AsNoTracking().Where(x => x.OrganizationId == organizationId && x.ClaimedAt == null && (kind == null || x.Kind == kind)).OrderByDescending(x => x.CreatedAt).Skip((number - 1) * 25).Take(25).Select(x => new { x.Id, x.Key, x.Kind, x.Size, x.CreatedAt }).ToArrayAsync(ct)
            });
        });
        group.MapGet("/menus/{menuId:guid}/versions", async (Guid organizationId, Guid menuId, MenuService menus, DineDbContext db, CancellationToken ct) =>
        {
            await menus.MenuAsync(organizationId, menuId, ct);
            return HuzstudioApiResults.Json(await db.Versions.AsNoTracking().Where(x => x.OrganizationId == organizationId && x.MenuId == menuId).OrderByDescending(x => x.Version).Take(50).Select(x => new { x.Id, x.Version, x.CreatedAt }).ToArrayAsync(ct));
        });
        group.MapGet("/menus/{menuId:guid}/versions/{versionId:guid}", async (Guid organizationId, Guid menuId, Guid versionId, DineDbContext db, CancellationToken ct) =>
        {
            var row = await db.Versions.AsNoTracking().SingleOrDefaultAsync(x => x.OrganizationId == organizationId && x.MenuId == menuId && x.Id == versionId, ct);
            return row is null ? Results.NotFound() : HuzstudioApiResults.Json(JsonData.Object(row.Snapshot));
        });
        group.MapPost("/menus/{menuId:guid}/versions/{versionId:guid}/restore", async (Guid organizationId, Guid menuId, Guid versionId, MenuService menus, DineDbContext db, CancellationToken ct) =>
        {
            var row = await db.Versions.AsNoTracking().SingleOrDefaultAsync(x => x.OrganizationId == organizationId && x.MenuId == menuId && x.Id == versionId, ct) ?? throw JsonData.Missing();
            // Restore to a new draft; publishing remains an explicit operator action.
            var snapshot = JsonData.Object(row.Snapshot);
            int categoryOrder = 0;
            foreach (var category in JsonData.Array(snapshot["categories"]).Select(JsonData.Obj))
            {
                category["sort_order"] = categoryOrder++;
                int productOrder = 0;
                foreach (var product in JsonData.Array(category["products"]).Select(JsonData.Obj))
                {
                    product["sort_order"] = productOrder++;
                    int groupOrder = 0;
                    foreach (var optionGroup in JsonData.Array(product["option_groups"]).Select(JsonData.Obj))
                    {
                        optionGroup["sort_order"] = groupOrder++;
                        int optionOrder = 0;
                        foreach (var option in JsonData.Array(optionGroup["options"]).Select(JsonData.Obj))
                        {
                            option["sort_order"] = optionOrder++;
                        }
                    }
                }
            }
            return HuzstudioApiResults.Json(await menus.ImportAsync(organizationId, MenuTree.Archive(snapshot, menuId), null, ct));
        });
    }
}
