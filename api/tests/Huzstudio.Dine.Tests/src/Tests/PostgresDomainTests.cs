using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class PostgresDomainTests
{
    [TestMethod]
    public async Task Domain_only_activates_after_real_adapter_ownership_tls_and_routing_readiness()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync(false);
        var ws = await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization);
        var settings = JsonData.Object(ws.Settings);
        settings["business_information"] = WorkspaceData.Business(new()
        {
            ["company_name"] = "Synthetic cafe"
        }, false);
        ws.Settings = settings.ToJsonString();
        await f.Database.SaveChangesAsync();
        var handler = new FixtureIngressHandler { Ready = false };
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:Origin"] = "https://ingress.example.invalid", ["DomainIngress:ServiceKey"] = new string('d', 40) }).Build();
        var service = new WorkspaceService(f.Database, f.Menus, config, new DomainIngressClient(new HttpClient(handler), config, new TestEnvironment()));
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ActivateAsync(f.Organization, CancellationToken.None));
        Assert.AreEqual(409, fault.Status);
        f.Database.ChangeTracker.Clear();
        Assert.IsFalse((await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization)).SubdomainActive);
        handler.Ready = true;
        var result = await service.ActivateAsync(f.Organization, CancellationToken.None);
        Assert.IsTrue(JsonData.Bool(result, "active"));
        f.Database.ChangeTracker.Clear();
        var domain = await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization);
        Assert.IsTrue(domain.SubdomainActive);
        Assert.AreEqual("Synthetic cafe", JsonData.Text(JsonData.Object(domain.PublishedBusiness), "company_name"));
    }
    [TestMethod]
    public async Task Missing_ingress_and_stale_domain_confirmation_preserve_existing_live_host()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        string original = (await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization)).Subdomain;
        var stale = await Assert.ThrowsExactlyAsync<DineFault>(() => f.Workspace.SaveDomainAsync(f.Organization, new() { ["subdomain"] = "new-host", ["expected_subdomain"] = "stale-host", ["confirmed"] = true }, CancellationToken.None));
        Assert.AreEqual(409, stale.Status);
        var missing = await Assert.ThrowsExactlyAsync<DineFault>(() => f.Workspace.SaveDomainAsync(f.Organization, new() { ["subdomain"] = "new-host", ["expected_subdomain"] = original, ["confirmed"] = true }, CancellationToken.None));
        Assert.AreEqual(503, missing.Status);
        f.Database.ChangeTracker.Clear();
        Assert.AreEqual(original, (await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization)).Subdomain);
    }
    [TestMethod]
    public async Task Workspace_read_does_not_leak_billing_receipts_or_allow_bypass_of_domain_readiness()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync(false);
        var row = await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization);
        var settings = JsonData.Object(row.Settings);
        settings["billing_details_protected"] = "must-not-leave-workspace";
        row.Settings = settings.ToJsonString();
        await f.Database.SaveChangesAsync();
        var value = await f.Workspace.ReadAsync(f.Organization, CancellationToken.None);
        Assert.IsFalse(value.ContainsKey("billing_details_protected"));
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.Workspace.SaveAsync(f.Organization, new() { ["expected_revision"] = row.Version.ToString(), ["onboarding_completed"] = true }, CancellationToken.None));
    }
    [TestMethod]
    public async Task Local_activation_publishes_only_loopback_site_and_qr_destination()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync(false);
        var row = await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization);
        var settings = JsonData.Object(row.Settings);
        settings["business_information"] = WorkspaceData.Business(new()
        {
            ["company_name"] = "Local synthetic cafe"
        }, false);
        row.Settings = settings.ToJsonString();
        await f.Database.SaveChangesAsync();
        var config = LocalDomainTests.Config();
        var ingress = new DomainIngressClient(new HttpClient(new FixtureLocalDomainHandler()), config, new TestEnvironment());
        var localMenus = new MenuService(f.Database, ingress.Addresses);
        var service = new WorkspaceService(f.Database, localMenus, config, ingress);
        await service.ActivateAsync(f.Organization, CancellationToken.None);
        f.Database.ChangeTracker.Clear();
        var domain = await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization);
        var registration = await service.DomainAsync(f.Organization, CancellationToken.None);
        string hostname = ingress.Addresses.PlatformHostname(domain.Subdomain);
        Assert.AreEqual("http://" + hostname + ":3003", JsonData.Text(registration!, "public_url"));
        var publicData = new PublicService(f.Database, new AllowedPublicationAccess(), ingress.Addresses);
        Assert.IsNotNull(await publicData.SiteAsync(hostname, CancellationToken.None));
        Assert.IsNull(await publicData.SiteAsync(domain.Subdomain + ".huzstudio.com", CancellationToken.None));
        Guid menu = await f.MenuAsync();
        Guid category = await f.CategoryAsync(menu);
        await f.ProductAsync(menu, category);
        var draft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        await localMenus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(draft, "source_token"), 0, CancellationToken.None);
        var changedPolicy = new DomainAddressPolicy(new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:PlatformDomain"] = "preview-dine.huzstudio.com" }).Build(), false);
        Assert.IsNull(changedPolicy.PublicUrl(domain));
        var changedPublic = new PublicService(f.Database, new AllowedPublicationAccess(), changedPolicy);
        Assert.IsNull(await changedPublic.SiteAsync(changedPolicy.PlatformHostname(domain.Subdomain), CancellationToken.None));
        Assert.AreEqual(0, (await changedPublic.MenusAsync(row.Id, null, CancellationToken.None)).Count);
        Assert.IsNull(await changedPublic.QrAsync(row.QrId, CancellationToken.None));
        var qr = await publicData.QrAsync(row.QrId, CancellationToken.None);
        Assert.AreEqual("http://" + hostname + ":3003", JsonData.Text(qr!, "destination"));
    }
}
