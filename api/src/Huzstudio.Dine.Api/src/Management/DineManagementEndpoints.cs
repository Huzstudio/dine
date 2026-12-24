using System.Text.Json;
using Huzstudio.AspNetCore;
using Microsoft.EntityFrameworkCore;

namespace Huzstudio.Dine;

public static class DineManagementEndpoints
{
    public static void MapDineManagement(this WebApplication app)
    {
        var group = app.MapGroup("/internal/admin/v1/dine");
        group.AddEndpointFilter(async (context, next) =>
        {
            var http = context.HttpContext;
            http.Response.Headers.CacheControl = "no-store";
            if (http.Request.QueryString.ToString().Length > 8192)
            {
                return Results.BadRequest();
            }
            var access = http.RequestServices.GetRequiredService<DineManagementAccess>();
            if (access.Actor(http.Request, DateTimeOffset.UtcNow) is null)
            {
                return Results.Unauthorized();
            }
            return await next(context);
        });
        group.MapGet("/businesses", ListAsync);
        group.MapGet("/issues", (HttpContext context, DineDbContext db, CancellationToken ct) => ListAsync(context, db, ct, true));
        group.MapGet("/businesses/{id:guid}", async (Guid id, DineDbContext db, CancellationToken ct) =>
        {
            var workspace = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (workspace is null)
            {
                return Results.NotFound();
            }
            var summaries = await SummariesAsync(db, [workspace], ct);
            var menus = await db.Menus.AsNoTracking().Where(x => x.RestaurantId == id && x.OrganizationId == workspace.OrganizationId)
                .OrderBy(x => x.SortOrder).ThenBy(x => x.Id).Select(x => new { x.Id, x.Name, x.IsActive, x.CategoryCount, x.ProductCount, x.MenuReady, x.UpdatedAt }).Take(101).ToListAsync(ct);
            var publications = await db.Publications.AsNoTracking().Where(x => x.RestaurantId == id && x.OrganizationId == workspace.OrganizationId)
                .OrderByDescending(x => x.PublishedAt).Select(x => new { x.MenuId, x.IsPublished, x.Revision, x.PublishedAt }).Take(101).ToListAsync(ct);
            return HuzstudioApiResults.Json(new
            {
                business = summaries[0],
                menus = menus.Take(100),
                menusTruncated = menus.Count > 100,
                publications = publications.Take(100),
                publicationsTruncated = publications.Count > 100,
                assetCount = await db.Assets.CountAsync(x => x.OrganizationId == workspace.OrganizationId && x.RestaurantId == id, ct),
                backupCount = await db.Backups.CountAsync(x => x.OrganizationId == workspace.OrganizationId && x.RestaurantId == id, ct)
            });
        });
    }
    private static async Task<IResult> ListAsync(HttpContext context, DineDbContext db, CancellationToken ct, bool issuesOnly = false)
    {
        var query = context.Request.Query;
        if (query.Keys.Any(key => key is not ("pageSize" or "cursor" or "search")) || query.Any(x => x.Value.Count != 1))
        {
            return Results.BadRequest();
        }
        int size = 25;
        if (query.ContainsKey("pageSize") && (!int.TryParse(query["pageSize"], out size) || size is < 1 or > 100))
        {
            return Results.BadRequest();
        }
        string search = query["search"].ToString().Trim(), cursor = query["cursor"].ToString();
        if (search.Length > 100 || cursor.Length > 4096)
        {
            return Results.BadRequest();
        }
        var access = context.RequestServices.GetRequiredService<DineManagementAccess>();
        string actor = access.Actor(context.Request, DateTimeOffset.UtcNow)!;
        Guid? after = cursor.Length > 0 ? access.ReadCursor(cursor, actor, search, size, issuesOnly, DateTimeOffset.UtcNow) : null;
        if (cursor.Length > 0 && after is null)
        {
            return Results.BadRequest();
        }
        string pattern = "%" + search.Replace(@"\", @"\\").Replace("%", @"\%").Replace("_", @"\_") + "%";
        var rows = db.Workspaces.FromSqlInterpolated($"SELECT * FROM \"Workspaces\" WHERE COALESCE(\"Settings\" -> 'business_information' ->> 'company_name', '') ILIKE {pattern}").AsNoTracking();
        if (after.HasValue)
        {
            rows = rows.Where(x => x.Id.CompareTo(after.Value) > 0);
        }
        var page = new List<DineBusinessSummary>();
        Guid? last = null;
        bool more = false;
        // Bound issue scans to 500 workspaces per request; a continuation can contain an empty page.
        var batch = await rows.OrderBy(x => x.Id).Take(issuesOnly ? 501 : size + 1).ToListAsync(ct);
        var summaries = await SummariesAsync(db, batch.Take(issuesOnly ? 500 : size).ToArray(), ct);
        foreach (var item in summaries)
        {
            last = item.Id;
            if (!issuesOnly || item.Issues.Length > 0)
            {
                page.Add(item);
            }
            if (page.Count == size)
            {
                break;
            }
        }
        more = last.HasValue && batch.Any(x => x.Id.CompareTo(last.Value) > 0);
        return HuzstudioApiResults.Json(new
        {
            items = page,
            nextCursor = more ? access.Cursor(last!.Value, actor, search, size, issuesOnly, DateTimeOffset.UtcNow) : null
        });
    }
    private static async Task<List<DineBusinessSummary>> SummariesAsync(DineDbContext db, WorkspaceRow[] workspaces, CancellationToken ct)
    {
        var ids = workspaces.Select(x => x.Id).ToArray();
        var domains = await db.Domains.AsNoTracking().Where(x => ids.Contains(x.RestaurantId)).ToListAsync(ct);
        var menus = await db.Menus.AsNoTracking().Where(x => ids.Contains(x.RestaurantId)).GroupBy(x => x.RestaurantId).Select(x => new { Id = x.Key, Count = x.Count() }).ToDictionaryAsync(x => x.Id, x => x.Count, ct);
        var published = await db.Publications.AsNoTracking().Where(x => ids.Contains(x.RestaurantId) && x.IsPublished).GroupBy(x => x.RestaurantId).Select(x => new { Id = x.Key, Count = x.Count() }).ToDictionaryAsync(x => x.Id, x => x.Count, ct);
        return workspaces.Select(row =>
        {
            using var settings = JsonDocument.Parse(row.Settings);
            var value = settings.RootElement;
            string name = value.TryGetProperty("business_information", out var business) ? Text(business, "company_name", "İsimsiz işletme") : "İsimsiz işletme";
            bool onboarded = value.TryGetProperty("onboarding_completed", out var complete) && complete.ValueKind == JsonValueKind.True;
            string plan = "free", status = "active";
            if (value.TryGetProperty("dine_subscription", out var subscription))
            {
                plan = Text(subscription, "plan", "free");
                status = Text(subscription, "status", "unknown");
            }
            var domain = domains.SingleOrDefault(x => x.RestaurantId == row.Id && x.OrganizationId == row.OrganizationId);
            int count = menus.GetValueOrDefault(row.Id), publishedCount = published.GetValueOrDefault(row.Id);
            var issues = new List<string>();
            if (!onboarded)
            {
                issues.Add("onboarding_incomplete");
            }
            if (onboarded && publishedCount == 0)
            {
                issues.Add("no_published_menu");
            }
            if (onboarded && domain?.SubdomainActive != true && (domain?.CustomDomain is null || domain.DomainStatus != "active"))
            {
                issues.Add("no_active_domain");
            }
            if (domain?.CustomDomain is not null && domain.DomainStatus != "active")
            {
                issues.Add("custom_domain_pending");
            }
            if (status is "past_due" or "unpaid")
            {
                issues.Add("payment_attention");
            }
            return new DineBusinessSummary(row.Id, row.OrganizationId, name, onboarded, plan, status, count, publishedCount,
                domain?.Subdomain, domain?.SubdomainActive ?? false, domain?.CustomDomain, domain?.DomainStatus, row.CreatedAt, issues.ToArray());
        }).ToList();
    }
    private static string Text(JsonElement value, string key, string fallback) => value.ValueKind == JsonValueKind.Object && value.TryGetProperty(key, out var property) && property.ValueKind == JsonValueKind.String ? property.GetString() ?? fallback : fallback;
}
