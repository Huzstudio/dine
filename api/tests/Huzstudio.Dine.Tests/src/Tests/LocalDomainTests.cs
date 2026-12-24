using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class LocalDomainTests
{
    internal static IConfiguration Config() => new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:Mode"] = "Local", ["DomainIngress:LocalPublicOrigin"] = "http://localhost:3003" }).Build();
    [TestMethod]
    public void Local_mode_fails_closed_outside_explicit_development_environments()
    {
        Assert.ThrowsExactly<InvalidOperationException>(() => new DomainAddressPolicy(Config(), false));
        Assert.ThrowsExactly<InvalidOperationException>(() => new DomainIngressClient(new HttpClient(), Config(), new TestEnvironment { EnvironmentName = "Production" }));
        foreach (string origin in new[] { "http://metadata.internal:3003", "http://cafe.localhost:3003", "https://localhost:3003", "http://localhost:3003/path", "http://user@localhost:3003" })
        {
            var config = new ConfigurationBuilder().AddConfiguration(Config()).AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:LocalPublicOrigin"] = origin }).Build();
            Assert.ThrowsExactly<InvalidOperationException>(() => new DomainAddressPolicy(config, true), origin);
        }
    }
    [TestMethod]
    public async Task Local_publication_probes_only_fixed_loopback_and_requires_actual_application_marker()
    {
        var handler = new FixtureLocalDomainHandler();
        var client = new DomainIngressClient(new HttpClient(handler), Config(), new TestEnvironment());
        var result = await client.InspectAsync("cafe-dine.localhost", Guid.NewGuid(), "synthetic", false, CancellationToken.None);
        Assert.IsTrue(DomainIngressClient.Ready(result));
        Assert.IsFalse(JsonData.Bool(result, "tlsReady"));
        Assert.AreEqual("http://127.0.0.1:3003/", handler.Destination!.AbsoluteUri);
        Assert.AreEqual("cafe-dine.localhost:3003", handler.Host);
        handler.Marker = false;
        Assert.IsFalse(DomainIngressClient.Ready(await client.InspectAsync("cafe-dine.localhost", Guid.NewGuid(), "synthetic", false, CancellationToken.None)));
        handler.Marker = true;
        handler.Status = System.Net.HttpStatusCode.Redirect;
        Assert.IsFalse(DomainIngressClient.Ready(await client.InspectAsync("cafe-dine.localhost", Guid.NewGuid(), "synthetic", false, CancellationToken.None)));
    }
    [TestMethod]
    public async Task Local_mode_never_activates_real_or_arbitrary_hostnames()
    {
        var handler = new FixtureLocalDomainHandler();
        var client = new DomainIngressClient(new HttpClient(handler), Config(), new TestEnvironment());
        foreach (string hostname in new[] { "cafe-dine.huzstudio.com", "cafe-dine.example", "localhost", "cafe.localhost", "evil.cafe-dine.localhost", "cafe-dine.localhost:3003" })
        {
            var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => client.InspectAsync(hostname, Guid.NewGuid(), "synthetic", false, CancellationToken.None));
            Assert.AreEqual("dine.local_domain_unsupported", fault.Code);
        }
        Assert.AreEqual(0, handler.Calls);
    }
    [TestMethod]
    public void Isolated_production_namespace_does_not_recognize_legacy_platform_hosts()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:PlatformDomain"] = "preview-dine.huzstudio.com" }).Build();
        var policy = new DomainAddressPolicy(config, false);
        Assert.AreEqual("https://cafe-dine.preview-dine.huzstudio.com", policy.PlatformUrl("cafe-dine"));
        Assert.IsTrue(policy.IsPlatformHostname("cafe-dine.preview-dine.huzstudio.com"));
        Assert.IsFalse(policy.IsPlatformHostname("cafe-dine.huzstudio.com"));
        Assert.IsFalse(policy.IsPlatformHostname("nested.cafe-dine.preview-dine.huzstudio.com"));
        var legacyProof = new DomainRow { Subdomain = "cafe-dine", SubdomainActive = true, VerifiedPlatformUrl = "https://cafe-dine.huzstudio.com" };
        Assert.IsFalse(policy.PlatformActive(legacyProof));
        Assert.IsNull(policy.PublicUrl(legacyProof));
        var local = new DomainAddressPolicy(Config(), true);
        Assert.AreEqual("http://cafe-dine.localhost:3003", local.PlatformUrl("cafe-dine"));
        Assert.IsNull(local.PublicUrl(new()
        {
            Subdomain = "cafe-dine",
            CustomDomain = "cafe.example",
            DomainStatus = "active"
        }));
    }
}
