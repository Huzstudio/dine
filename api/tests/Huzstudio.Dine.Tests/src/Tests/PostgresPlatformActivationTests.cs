using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class PostgresPlatformActivationTests
{
    [TestMethod]
    public async Task Operator_activation_requires_actual_ingress_proof_and_preserves_business_custom_domain_and_qr()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var row = await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization);
        string label = row.Subdomain, business = row.PublishedBusiness;
        row.SubdomainActive = false;
        row.VerifiedPlatformUrl = null;
        row.CustomDomain = "menu.customer.example";
        await f.Database.SaveChangesAsync();
        string qr = (await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization)).QrId;
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["DomainIngress:Mode"] = "Manual",
            ["DomainIngress:PlatformDomain"] = "preview-dine.huzstudio.com",
            ["DomainIngress:PlatformDomainOverrides:" + label] = "huzstudio.com",
            ["DomainIngress:PublicAddresses:0"] = "93.184.216.34"
        }).Build();
        var network = new FixtureManualNetwork { Tls = false, Txt = [] };
        var ingress = new DomainIngressClient(new HttpClient(), config, new TestEnvironment(), new ManualDomainVerifier(network, config, new TestEnvironment()));
        await Assert.ThrowsExactlyAsync<DineFault>(() => PlatformDomainActivation.ActivateAsync(f.Menus, f.Database, ingress, f.Organization, label, CancellationToken.None));
        f.Database.ChangeTracker.Clear();
        Assert.IsFalse((await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization)).SubdomainActive);
        network.Tls = true;
        await PlatformDomainActivation.ActivateAsync(f.Menus, f.Database, ingress, f.Organization, label, CancellationToken.None);
        f.Database.ChangeTracker.Clear();
        row = await f.Database.Domains.SingleAsync(d => d.OrganizationId == f.Organization);
        Assert.IsTrue(row.SubdomainActive);
        Assert.AreEqual("https://" + label + ".huzstudio.com", row.VerifiedPlatformUrl);
        Assert.IsTrue(System.Text.Json.Nodes.JsonNode.DeepEquals(JsonData.Object(business), JsonData.Object(row.PublishedBusiness)));
        Assert.AreEqual("menu.customer.example", row.CustomDomain);
        Assert.AreEqual("pending", row.DomainStatus);
        Assert.AreEqual(qr, (await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization)).QrId);
        Guid version = row.Version;
        await PlatformDomainActivation.ActivateAsync(f.Menus, f.Database, ingress, f.Organization, label, CancellationToken.None);
        Assert.AreEqual(version, row.Version);
        var site = new PublicService(f.Database, new AllowedPublicationAccess(), ingress.Addresses);
        Assert.IsNotNull(await site.SiteAsync(label + ".huzstudio.com", CancellationToken.None));
        Assert.IsNull(await site.SiteAsync(label + ".preview-dine.huzstudio.com", CancellationToken.None));
        await Assert.ThrowsExactlyAsync<DineFault>(() => PlatformDomainActivation.ActivateAsync(f.Menus, f.Database, ingress, f.Organization, "other-dine", CancellationToken.None));
    }
}
