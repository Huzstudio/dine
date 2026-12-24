using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Npgsql;
namespace Huzstudio.Dine;

public sealed class WorkspaceService(DineDbContext db, MenuService menus, IConfiguration config, DomainIngressClient ingress)
{
    public async Task<JsonObject> ReadAsync(Guid org, CancellationToken ct)
    {
        var row = await menus.WorkspaceAsync(org, ct);
        var settings = JsonData.Object(row.Settings);
        var result = JsonData.Pick(settings, "business_information", "onboarding_completed", "onboarding_completed_steps", "dine_locale", "qr_designs", "dine_subscription");
        result["restaurant"] = new JsonObject { ["id"] = row.Id.ToString(), ["organization_id"] = org.ToString(), ["qr_id"] = row.QrId, ["qr_url"] = (config["Dine:PublicOrigin"] ?? "").TrimEnd('/') + "/dine/q/" + row.QrId };
        result["business_revision"] = row.Version.ToString();
        result["domain_provider_configured"] = ingress.Configured;
        var domain = await db.Domains.AsNoTracking().SingleOrDefaultAsync(d => d.OrganizationId == org, ct);
        result["domains"] = domain is null ? null : Domain(domain, LegacyTenantEntitlements.AllowsCustomDomain(settings, domain.CustomDomain));
        return result;
    }
    public async Task<JsonObject> InitializeAsync(Guid org, CancellationToken ct)
    {
        if (!await db.Workspaces.AnyAsync(w => w.OrganizationId == org, ct))
        {
            db.Workspaces.Add(new()
            {
                OrganizationId = org,
                Settings = WorkspaceData.Defaults().ToJsonString()
            });
            try
            {
                await db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation }) { db.ChangeTracker.Clear(); }
        }
        return await ReadAsync(org, ct);
    }
    public async Task<JsonObject> SaveAsync(Guid org, JsonObject input, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var row = await menus.WorkspaceAsync(org, ct, true);
        string expected = JsonData.Text(input, "expected_revision");
        if (!Guid.TryParse(expected, out var stamp) || stamp != row.Version)
        {
            throw JsonData.Conflict();
        }
        var settings = JsonData.Object(row.Settings);
        WorkspaceData.Update(settings, input);
        if (settings["business_information"] is JsonObject b)
        {
            foreach (string field in new[] { "logo_key", "cover_key" })
            {
                string key = JsonData.Text(b, field);
                string kind = field == "logo_key" ? "logo" : "cover";
                if (key.Length > 0 && !await db.Assets.AnyAsync(a => a.OrganizationId == org && a.RestaurantId == row.Id && a.Key == key && a.Kind == kind && a.ClaimedAt == null, ct))
                {
                    throw JsonData.Invalid();
                }
            }
        }
        if (input["business_information"] is not null)
        {
            var domain = await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == org, ct);
            if (domain is not null)
            {
                domain.PublishedBusiness = JsonData.Obj(settings["business_information"]).ToJsonString();
            }
        }
        if (JsonData.Int(settings, "onboarding_completed_steps") >= 4 && !(await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == org, ct) is { } activeDomain && ingress.Addresses.PlatformActive(activeDomain)))
        {
            throw new DineFault(409, "dine.domain_not_ready");
        }
        row.Settings = settings.ToJsonString();
        row.Version = Guid.NewGuid();
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return await ReadAsync(org, ct);
    }
    public JsonObject Domain(DomainRow row, bool customDomainAllowed = false) => new() { ["platform_hostname"] = ingress.Addresses.PlatformHostname(row.Subdomain), ["public_url"] = ingress.Addresses.PublicUrl(row, customDomainAllowed), ["user_id"] = row.OrganizationId.ToString(), ["subdomain"] = row.Subdomain, ["subdomain_active"] = ingress.Addresses.PlatformActive(row), ["custom_domain"] = row.CustomDomain, ["custom_domain_allowed"] = customDomainAllowed, ["domain_status"] = row.DomainStatus, ["verification_token"] = row.VerificationToken, ["published_business"] = JsonData.Object(row.PublishedBusiness), ["version"] = row.Version.ToString() };
    public async Task<JsonObject?> DomainAsync(Guid org, CancellationToken ct)
    {
        var row = await db.Domains.AsNoTracking().SingleOrDefaultAsync(d => d.OrganizationId == org, ct);
        if (row is null)
            return null;
        var workspace = await menus.WorkspaceAsync(org, ct);
        return Domain(row, LegacyTenantEntitlements.AllowsCustomDomain(JsonData.Object(workspace.Settings), row.CustomDomain));
    }
    public static string Subdomain(string raw)
    {
        string value = raw.Trim().ToLowerInvariant();
        if (new[] { "dine", "www", "api", "app", "admin", "auth", "dashboard", "mail", "smtp", "cdn", "assets", "static", "support", "onboarding", "status", "dev", "staging", "test", "localhost", "ns1", "ns2" }.Contains(value, StringComparer.Ordinal))
        {
            throw JsonData.Invalid();
        }
        if (!value.EndsWith("-dine", StringComparison.Ordinal))
        {
            value += "-dine";
        }
        if (value.Length < 2 || value.Length > 63 || !Regex.IsMatch(value, "^[a-z0-9]+(?:-[a-z0-9]+)*$", RegexOptions.CultureInvariant))
        {
            throw JsonData.Invalid();
        }
        return value;
    }
    public static string Custom(string raw)
    {
        string value = raw.Trim().ToLowerInvariant();
        if (value.Length > 253 || !Regex.IsMatch(value, "^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}$", RegexOptions.CultureInvariant) || value == "huzstudio.com" || value.EndsWith(".huzstudio.com", StringComparison.Ordinal))
        {
            throw JsonData.Invalid();
        }
        return value;
    }
    public async Task<JsonObject> AvailabilityAsync(Guid org, string value, CancellationToken ct)
    {
        string subdomain = Subdomain(value);
        return new()
        {
            ["subdomain"] = subdomain,
            ["available"] = !await db.Domains.AnyAsync(d => d.Subdomain == subdomain && d.OrganizationId != org, ct)
        };
    }
    public async Task<JsonObject> SaveDomainAsync(Guid org, JsonObject input, CancellationToken ct)
    {
        JsonData.Keys(input, "subdomain", "custom_domain", "expected_subdomain", "expected_domain", "confirmed", "expected_version");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var ws = await menus.WorkspaceAsync(org, ct, true);
        var row = await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == org, ct);
        if (row is not null && input.ContainsKey("expected_version") && JsonData.Text(input, "expected_version") != row.Version.ToString())
        {
            throw JsonData.Conflict();
        }
        bool added = row is null;
        row ??= new()
        {
            OrganizationId = org,
            RestaurantId = ws.Id
        };
        if (input.ContainsKey("subdomain"))
        {
            string value = Subdomain(JsonData.Text(input, "subdomain"));
            if (await db.Domains.AnyAsync(d => d.Subdomain == value && d.OrganizationId != org, ct))
            {
                throw new DineFault(409, "dine.domain_unavailable");
            }
            if (row.Subdomain != value)
            {
                if (row.SubdomainActive)
                {
                    if (JsonData.Text(input, "expected_subdomain") != row.Subdomain)
                    {
                        throw JsonData.Conflict();
                    }
                    if (!JsonData.Bool(input, "confirmed"))
                    {
                        throw JsonData.Invalid();
                    }
                    var readiness = await ingress.InspectAsync(ingress.Addresses.PlatformHostname(value), ws.Id, row.VerificationToken, false, ct);
                    if (!DomainIngressClient.Ready(readiness))
                    {
                        throw new DineFault(409, "dine.domain_not_ready");
                    }
                }
                row.Subdomain = value;
                if (row.SubdomainActive)
                {
                    row.VerifiedPlatformUrl = ingress.Addresses.PlatformUrl(value);
                }
            }
        }
        if (input.ContainsKey("custom_domain"))
        {
            string value = input["custom_domain"] is null ? "" : JsonData.Text(input, "custom_domain");
            string? domain = value.Length == 0 ? null : Custom(value);
            if (row.CustomDomain is not null && row.CustomDomain != domain)
            {
                if (!JsonData.Bool(input, "confirmed"))
                {
                    throw JsonData.Invalid();
                }
                if (domain is null && JsonData.Text(input, "expected_domain") != row.CustomDomain)
                {
                    throw JsonData.Conflict();
                }
            }
            var settings = JsonData.Object(ws.Settings);
            if (domain is not null && !LegacyTenantEntitlements.AllowsCustomDomain(settings, domain))
            {
                throw new DineFault(409, "dine.paid_feature");
            }
            if (domain is not null && await db.Domains.AnyAsync(d => d.CustomDomain == domain && d.OrganizationId != org, ct))
            {
                throw new DineFault(409, "dine.domain_unavailable");
            }
            if (row.CustomDomain != domain)
            {
                row.CustomDomain = domain;
                row.DomainStatus = "pending";
                row.VerificationToken = Guid.NewGuid().ToString("N");
            }
        }
        if (row.Subdomain.Length == 0)
        {
            throw JsonData.Invalid();
        }
        row.Version = Guid.NewGuid();
        if (added)
        {
            db.Domains.Add(row);
        }
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation }) { throw new DineFault(409, "dine.domain_unavailable"); }
        await tx.CommitAsync(ct);
        return Domain(row, LegacyTenantEntitlements.AllowsCustomDomain(JsonData.Object(ws.Settings), row.CustomDomain));
    }
    public async Task<JsonObject> SetupAsync(Guid org, CancellationToken ct)
    {
        var row = await db.Domains.AsNoTracking().SingleOrDefaultAsync(d => d.OrganizationId == org, ct) ?? throw JsonData.Missing();
        string? target = config["DomainIngress:TargetCname"];
        string? ip = config["DomainIngress:TargetIPv4"];
        var records = new JsonArray();
        if (row.CustomDomain is not null)
        {
            records.Add(new JsonObject { ["type"] = "TXT", ["name"] = "_huzstudio-verification." + row.CustomDomain, ["value"] = row.VerificationToken });
            if (!string.IsNullOrEmpty(target))
            {
                records.Add(new JsonObject { ["type"] = "CNAME", ["name"] = row.CustomDomain, ["value"] = target });
            }
            else if (!string.IsNullOrEmpty(ip))
            {
                records.Add(new JsonObject { ["type"] = "A", ["name"] = row.CustomDomain, ["value"] = ip });
            }
        }
        return new()
        {
            ["domain"] = row.CustomDomain ?? ingress.Addresses.PlatformHostname(row.Subdomain),
            ["records"] = records,
            ["active"] = row.CustomDomain is null ? ingress.Addresses.PlatformActive(row) : ingress.Addresses.CustomActive(row, LegacyTenantEntitlements.AllowsCustomDomain(JsonData.Object((await menus.WorkspaceAsync(org, ct)).Settings), row.CustomDomain)),
            ["cloudflare"] = false
        };
    }
    public async Task<JsonObject> ActivateAsync(Guid org, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var ws = await menus.WorkspaceAsync(org, ct, true);
        var row = await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == org, ct) ?? throw JsonData.Missing();
        var status = await ingress.InspectAsync(ingress.Addresses.PlatformHostname(row.Subdomain), ws.Id, row.VerificationToken, false, ct);
        if (!DomainIngressClient.Ready(status))
        {
            throw new DineFault(409, "dine.domain_not_ready");
        }
        var settings = JsonData.Object(ws.Settings);
        row.PublishedBusiness = WorkspaceData.Business(JsonData.Obj(settings["business_information"]), WorkspaceData.Paid(settings), JsonData.Obj(settings["business_information"])).ToJsonString();
        row.SubdomainActive = true;
        row.VerifiedPlatformUrl = ingress.Addresses.PlatformUrl(row.Subdomain);
        row.Version = Guid.NewGuid();
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return DomainIngressClient.Setup(status);
    }
    public async Task<JsonObject> VerifyAsync(Guid org, bool prepare, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var ws = await menus.WorkspaceAsync(org, ct, true);
        var row = await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == org, ct) ?? throw JsonData.Missing();
        if (row.CustomDomain is null)
        {
            throw JsonData.Invalid();
        }
        var settings = JsonData.Object(ws.Settings);
        if (!LegacyTenantEntitlements.AllowsCustomDomain(settings, row.CustomDomain))
        {
            throw new DineFault(409, "dine.paid_feature");
        }
        var status = await ingress.InspectAsync(row.CustomDomain, ws.Id, row.VerificationToken, prepare, ct);
        row.DomainStatus = DomainIngressClient.Ready(status) ? "active" : "pending";
        row.Version = Guid.NewGuid();
        if (row.DomainStatus == "active")
        {
            row.PublishedBusiness = WorkspaceData.Business(JsonData.Obj(settings["business_information"]), WorkspaceData.Paid(settings), JsonData.Obj(settings["business_information"]), LegacyTenantEntitlements.SocialLinkLimit(settings, WorkspaceData.Paid(settings) ? 20 : 1)).ToJsonString();
        }
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return DomainIngressClient.Setup(status);
    }
    public async Task<JsonObject> SummaryAsync(Guid org, CancellationToken ct)
    {
        var ws = await menus.WorkspaceAsync(org, ct);
        var list = await db.Menus.AsNoTracking().Where(m => m.OrganizationId == org).Select(m => new { m.CategoryCount, m.ProductCount, m.MenuReady, m.UpdatedAt }).ToArrayAsync(ct);
        int published = await db.Publications.CountAsync(p => p.OrganizationId == org && p.IsPublished, ct);
        return new()
        {
            ["menus"] = list.Length,
            ["categories"] = list.Sum(m => m.CategoryCount),
            ["products"] = list.Sum(m => m.ProductCount),
            ["published"] = published,
            ["latest"] = list.Length == 0 ? null : JsonData.Time(list.Max(m => m.UpdatedAt)),
            ["menu_ready"] = list.Any(m => m.MenuReady),
            ["qr_id"] = ws.QrId
        };
    }
}
