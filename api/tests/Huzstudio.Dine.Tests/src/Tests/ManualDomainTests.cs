using System.Net;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class ManualDomainTests
{
    private static IConfiguration Config() => new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:Mode"] = "Manual", ["DomainIngress:PublicAddresses:0"] = "93.184.216.34" }).Build();
    [TestMethod]
    public async Task Manual_mode_works_without_broker_and_requires_current_txt_route_and_tls_marker()
    {
        var network = new FixtureManualNetwork();
        var config = Config();
        var verifier = new ManualDomainVerifier(network, config, new TestEnvironment());
        var client = new DomainIngressClient(new HttpClient(), config, new TestEnvironment(), verifier);
        Assert.IsTrue(client.Configured);
        var result = await client.InspectAsync("cafe.example", Guid.NewGuid(), "synthetic-verification", false, CancellationToken.None);
        Assert.IsTrue(DomainIngressClient.Ready(result));
        Assert.AreEqual(IPAddress.Parse("93.184.216.34"), network.ProbedAddresses.Single());
        network.Tls = false;
        Assert.IsFalse(DomainIngressClient.Ready(await client.InspectAsync("cafe.example", Guid.NewGuid(), "synthetic-verification", false, CancellationToken.None)));
    }
    [TestMethod]
    public async Task Unowned_or_mixed_foreign_routes_never_trigger_https_probe()
    {
        var network = new FixtureManualNetwork { Txt = [] };
        var verifier = new ManualDomainVerifier(network, Config(), new TestEnvironment());
        Assert.IsFalse(DomainIngressClient.Ready(await verifier.InspectAsync("cafe.example", "synthetic-verification", CancellationToken.None)));
        Assert.AreEqual(0, network.ProbeCalls);
        network.Txt = ["synthetic-verification"];
        network.Addresses = [IPAddress.Parse("93.184.216.34"), IPAddress.Parse("8.8.8.8")];
        Assert.IsFalse(DomainIngressClient.Ready(await verifier.InspectAsync("cafe.example", "synthetic-verification", CancellationToken.None)));
        Assert.AreEqual(0, network.ProbeCalls);
    }
    [TestMethod]
    public void Manual_ingress_cannot_connect_to_private_or_metadata_addresses_in_production()
    {
        foreach (string address in new[] { "127.0.0.1", "10.0.0.1", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fc00::1", "fe80::1", "::ffff:127.0.0.1" })
        {
            Assert.IsFalse(ManualDomainVerifier.Allowed(IPAddress.Parse(address), false), address);
        }
        Assert.IsTrue(ManualDomainVerifier.Allowed(IPAddress.Parse("93.184.216.34"), false));
        Assert.IsTrue(ManualDomainVerifier.Allowed(IPAddress.Parse("2606:4700::1111"), false));
    }
}
