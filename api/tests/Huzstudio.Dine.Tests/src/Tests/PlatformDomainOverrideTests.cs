using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class PlatformDomainOverrideTests
{
    [TestMethod]
    public void Exact_label_override_moves_only_the_configured_restaurant_and_requires_new_verification()
    {
        var policy = new DomainAddressPolicy(new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["DomainIngress:PlatformDomain"] = "preview-dine.huzstudio.com",
            ["DomainIngress:PlatformDomainOverrides:mmos-dine"] = "huzstudio.com"
        }).Build(), false);
        Assert.AreEqual("mmos-dine.huzstudio.com", policy.PlatformHostname("mmos-dine"));
        Assert.AreEqual("other-dine.preview-dine.huzstudio.com", policy.PlatformHostname("other-dine"));
        Assert.AreEqual("mmos-dine", policy.PlatformLabel("mmos-dine.huzstudio.com"));
        Assert.IsNull(policy.PlatformLabel("mmos-dine.preview-dine.huzstudio.com"));
        Assert.IsNull(policy.PlatformLabel("other-dine.huzstudio.com"));
        Assert.IsNull(policy.PlatformLabel("x.mmos-dine.huzstudio.com"));
        Assert.IsFalse(policy.PlatformActive(new DomainRow { Subdomain = "mmos-dine", SubdomainActive = true, VerifiedPlatformUrl = "https://mmos-dine.preview-dine.huzstudio.com" }));
    }
    [TestMethod]
    [DataRow("bad.label", "huzstudio.com")]
    [DataRow("mmos-dine", "https://huzstudio.com")]
    [DataRow("mmos-dine", "huzstudio.com/path")]
    [DataRow("mmos-dine", "Huzstudio.com")]
    public void Invalid_operator_overrides_fail_startup(string label, string domain)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["DomainIngress:PlatformDomainOverrides:" + label] = domain }).Build();
        Assert.ThrowsExactly<InvalidOperationException>(() => new DomainAddressPolicy(config, false));
    }
}
