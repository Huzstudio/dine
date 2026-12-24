using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class DomainIngressTests
{
    private static IConfiguration Configuration() => new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:Origin"] = "https://ingress.example.invalid", ["DomainIngress:ServiceKey"] = new string('d', 40) }).Build();
    [TestMethod]
    public async Task Configured_ingress_requires_matching_host_and_all_three_ready_signals()
    {
        var handler = new FixtureIngressHandler();
        var client = new DomainIngressClient(new HttpClient(handler), Configuration(), new TestEnvironment());
        var ready = await client.InspectAsync("cafe-dine.huzstudio.com", Guid.NewGuid(), "synthetic-verification", false, CancellationToken.None);
        Assert.IsTrue(DomainIngressClient.Ready(ready));
        handler.Ready = false;
        Assert.IsFalse(DomainIngressClient.Ready(await client.InspectAsync("cafe-dine.huzstudio.com", Guid.NewGuid(), "synthetic-verification", false, CancellationToken.None)));
        handler.WrongHostname = "unrelated.example";
        var mismatch = await Assert.ThrowsExactlyAsync<DineFault>(() => client.InspectAsync("cafe-dine.huzstudio.com", Guid.NewGuid(), "synthetic-verification", false, CancellationToken.None));
        Assert.AreEqual(503, mismatch.Status);
    }
    [TestMethod]
    public async Task Missing_provider_never_reports_success_or_makes_external_request()
    {
        var handler = new FixtureIngressHandler();
        var client = new DomainIngressClient(new HttpClient(handler), new ConfigurationBuilder().Build(), new TestEnvironment());
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => client.InspectAsync("cafe-dine.huzstudio.com", Guid.NewGuid(), "synthetic-verification", false, CancellationToken.None));
        Assert.AreEqual(503, fault.Status);
        Assert.AreEqual(0, handler.Calls);
    }
    [TestMethod]
    public async Task Provider_redirect_is_not_treated_as_readiness()
    {
        var handler = new FixtureIngressHandler { Status = System.Net.HttpStatusCode.Redirect };
        var client = new DomainIngressClient(new HttpClient(handler), Configuration(), new TestEnvironment());
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => client.InspectAsync("cafe-dine.huzstudio.com", Guid.NewGuid(), "synthetic-verification", false, CancellationToken.None));
        Assert.AreEqual(503, fault.Status);
    }
}
