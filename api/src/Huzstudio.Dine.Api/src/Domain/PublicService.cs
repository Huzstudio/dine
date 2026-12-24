using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public sealed class PublicService(DineDbContext db, IProductPublicationAccess access, DomainAddressPolicy? addresses = null)
{
    private readonly DomainAddressPolicy addressPolicy = addresses ?? DomainAddressPolicy.Default;
    public async Task<JsonObject?> SiteAsync(string hostname, CancellationToken ct)
    {
        if (hostname.Length > 253 || hostname != hostname.ToLowerInvariant() || hostname.Any(char.IsWhiteSpace))
        {
            return null;
        }
        string label = addressPolicy.PlatformLabel(hostname) ?? "";
        bool custom = !addressPolicy.IsLocal;
        var domain = await db.Domains.AsNoTracking().SingleOrDefaultAsync(d => d.Subdomain == label && d.SubdomainActive || custom && d.CustomDomain == hostname && d.DomainStatus == "active", ct);
        if (domain is null || domain.Subdomain == label && !addressPolicy.PlatformActive(domain))
        {
            return null;
        }
        var workspace = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(w => w.OrganizationId == domain.OrganizationId, ct);
        if (workspace is null || !await access.EnabledAsync(workspace.OrganizationId, ct))
        {
            return null;
        }
        var settings = JsonData.Object(workspace.Settings);
        bool paid = WorkspaceData.Paid(settings);
        bool customDomainAllowed = LegacyTenantEntitlements.AllowsCustomDomain(settings, hostname);
        if (domain.CustomDomain == hostname && !customDomainAllowed)
        {
            return null;
        }
        var business = JsonData.Object(domain.PublishedBusiness);
        if (JsonData.Text(business, "company_name").Length == 0)
        {
            return null;
        }
        if (!paid)
        {
            if (business["social_links"] is JsonArray links)
            {
                business["social_links"] = new JsonArray(links.Take(1).Select(JsonData.Clone).ToArray());
            }
            business["opening_hours"] = new JsonArray();
            business["special_closures"] = new JsonArray();
        }
        return new()
        {
            ["business"] = business,
            ["published_business"] = business.DeepClone(),
            ["restaurant_id"] = workspace.Id.ToString(),
            ["owner_id"] = workspace.OrganizationId.ToString(),
            ["paid"] = paid,
            ["account_active"] = true,
            ["custom_domain_allowed"] = customDomainAllowed
        };
    }
    public async Task<JsonArray> MenusAsync(Guid restaurant, Guid? menu, CancellationToken ct)
    {
        var ws = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(w => w.Id == restaurant, ct);
        if (ws is null || !await access.EnabledAsync(ws.OrganizationId, ct))
        {
            return new();
        }
        var domain = await db.Domains.AsNoTracking().SingleOrDefaultAsync(d => d.OrganizationId == ws.OrganizationId, ct);
        var settings = JsonData.Object(ws.Settings);
        bool paid = WorkspaceData.Paid(settings);
        bool customDomainAllowed = LegacyTenantEntitlements.AllowsCustomDomain(settings, domain?.CustomDomain);
        if (domain is null || !addressPolicy.PlatformActive(domain) && !addressPolicy.CustomActive(domain, customDomainAllowed) || JsonData.Text(JsonData.Object(domain.PublishedBusiness), "company_name").Length == 0)
        {
            return new();
        }
        var rows = await db.Publications.AsNoTracking().Where(p => p.OrganizationId == ws.OrganizationId && p.RestaurantId == restaurant && p.IsPublished && (menu == null || p.MenuId == menu)).OrderByDescending(p => p.IsDefault).ThenBy(p => p.MenuId).ToArrayAsync(ct);
        var result = new JsonArray();
        foreach (var row in rows)
        {
            var snapshot = JsonData.Object(row.Snapshot);
            var experience = Experience.Validate(JsonData.Obj(snapshot["experience"]));
            if (!paid)
            {
                experience = Experience.Free(experience);
            }
            snapshot["experience"] = experience;
            if (Experience.Scheduled(experience, DateTimeOffset.UtcNow))
            {
                result.Add(new JsonObject { ["id"] = row.MenuId.ToString(), ["snapshot"] = snapshot });
            }
        }
        return result;
    }
    public async Task<JsonObject?> QrAsync(string identity, CancellationToken ct)
    {
        if (identity.Length > 36)
        {
            return null;
        }
        var ws = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(w => w.QrId == identity || w.Id.ToString() == identity, ct);
        if (ws is null)
        {
            return null;
        }
        var domain = await db.Domains.AsNoTracking().SingleOrDefaultAsync(d => d.OrganizationId == ws.OrganizationId, ct);
        if (domain is null)
        {
            return null;
        }
        bool paid = WorkspaceData.Paid(JsonData.Object(ws.Settings));
        string? destination = addressPolicy.PublicUrl(domain, LegacyTenantEntitlements.AllowsCustomDomain(JsonData.Object(ws.Settings), domain.CustomDomain));
        if (destination is null || (await MenusAsync(ws.Id, null, ct)).Count == 0)
        {
            return null;
        }
        return new()
        {
            ["destination"] = destination,
            ["business"] = JsonData.Object(domain.PublishedBusiness),
            ["owner_id"] = ws.OrganizationId.ToString(),
            ["paid"] = paid
        };
    }
    public async Task<bool> ReferencesAsync(Guid organization, string key, CancellationToken ct)
    {
        var workspace = await db.Workspaces.AsNoTracking().SingleOrDefaultAsync(w => w.OrganizationId == organization, ct);
        if (workspace is null)
        {
            return false;
        }
        var domain = await db.Domains.AsNoTracking().SingleOrDefaultAsync(d => d.OrganizationId == organization, ct);
        var menus = await MenusAsync(workspace.Id, null, ct);
        if (menus.Count == 0)
        {
            return false;
        }
        if (domain is not null)
        {
            var business = JsonData.Object(domain.PublishedBusiness);
            if (JsonData.Text(business, "logo_key") == key || JsonData.Text(business, "cover_key") == key)
            {
                return true;
            }
        }
        return menus.SelectMany(node => JsonData.Array(JsonData.Obj(node)["snapshot"]?["categories"])).SelectMany(node => JsonData.Array(JsonData.Obj(node)["products"])).Select(JsonData.Obj).Any(product => JsonData.Text(product, "image_key") == key);
    }
}
