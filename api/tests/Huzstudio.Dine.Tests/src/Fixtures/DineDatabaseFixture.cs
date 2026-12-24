using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

internal sealed class DineDatabaseFixture : IAsyncDisposable
{
    internal Guid Organization { get; } = Guid.NewGuid();
    internal DbContextOptions<DineDbContext> Options
    {
        get;
    }
    internal DineDbContext Database
    {
        get;
    }
    internal MenuService Menus
    {
        get;
    }
    internal WorkspaceService Workspace
    {
        get;
    }
    internal DineDatabaseFixture()
    {
        string? connection = Environment.GetEnvironmentVariable("DINE_TEST_CONNECTION");
        if (string.IsNullOrWhiteSpace(connection))
        {
            Assert.Inconclusive("Use scripts/verify-postgres.py for the isolated PostgreSQL suite.");
        }
        Options = new DbContextOptionsBuilder<DineDbContext>().UseNpgsql(connection).Options;
        Database = new(Options);
        Menus = new(Database);
        var config = new ConfigurationBuilder().Build();
        Workspace = new(Database, Menus, config, new DomainIngressClient(new HttpClient(), config, new TestEnvironment()));
    }
    internal async Task InitializeAsync(bool publishedDomain = true)
    {
        await Workspace.InitializeAsync(Organization, CancellationToken.None);
        var row = await Database.Workspaces.SingleAsync(w => w.OrganizationId == Organization);
        var settings = WorkspaceData.Defaults();
        settings["onboarding_completed"] = true;
        settings["onboarding_completed_steps"] = 5;
        row.Settings = settings.ToJsonString();
        Database.Domains.Add(new()
        {
            OrganizationId = Organization,
            RestaurantId = row.Id,
            Subdomain = "fixture-" + Organization.ToString("N") + "-dine",
            SubdomainActive = publishedDomain,
            VerifiedPlatformUrl = "https://fixture-" + Organization.ToString("N") + "-dine.huzstudio.com",
            PublishedBusiness = "{\"company_name\":\"Synthetic café\",\"social_links\":[],\"opening_hours\":[],\"special_closures\":[]}"
        });
        await Database.SaveChangesAsync();
    }
    internal async Task<Guid> MenuAsync(string name = "Menü") => Guid.Parse(JsonData.Text(await Menus.CreateAsync(Organization, new() { ["name"] = name }, CancellationToken.None), "id"));
    internal async Task<Guid> CategoryAsync(Guid menu) => Guid.Parse(JsonData.Text(await Menus.SaveCategoryAsync(Organization, menu, null, new() { ["name"] = "İçecek" }, null, CancellationToken.None), "id"));
    internal async Task<JsonObject> ProductAsync(Guid menu, Guid category, string name = "Kahve") => await Menus.SaveProductAsync(Organization, menu, null, new() { ["name"] = name, ["price_minor"] = 12500, ["category_id"] = category.ToString() }, null, CancellationToken.None);
    public async ValueTask DisposeAsync()
    {
        await Database.BillingCommands.Where(e => e.OrganizationId == Organization).ExecuteDeleteAsync();
        await Database.Events.Where(e => e.OrganizationId == Organization).ExecuteDeleteAsync();
        await Database.Backups.Where(e => e.OrganizationId == Organization).ExecuteDeleteAsync();
        await Database.Assets.Where(e => e.OrganizationId == Organization).ExecuteDeleteAsync();
        await Database.Domains.Where(e => e.OrganizationId == Organization).ExecuteDeleteAsync();
        await Database.Workspaces.Where(e => e.OrganizationId == Organization).ExecuteDeleteAsync();
        await Database.DisposeAsync();
    }
}
