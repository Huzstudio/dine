using System.Text;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class PolarWebhookTests
{
    private static readonly byte[] Body = Encoding.UTF8.GetBytes("{\"type\":\"subscription.updated\",\"data\":{\"id\":\"fixture\"}}");
    private static readonly DateTimeOffset Now = DateTimeOffset.FromUnixTimeSeconds(1792861200);
    private const string RawSignature = "v1,AtgtzLvSJRc8MGiSIzFINd+HxSKhG9fzO2ZO23Nda/c=";
    [TestMethod]
    public void Known_raw_and_standard_whsec_decoded_vectors_are_accepted()
    {
        Assert.IsTrue(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature, Body, Now));
        Assert.IsTrue(PolarWebhook.Verify("whsec_Zml4dHVyZS1kZWNvZGVkLWtleQ==", "evt_fixture-42", "1792861200", "v1,YkKVC3UzR5uw6PbqBTeDT3OMWbV47VEfWM3j5Bp2UpQ=", Body, Now));
        Assert.IsTrue(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", "v2,ignored v1,invalid " + RawSignature, Body, Now));
    }
    [TestMethod]
    public void Body_id_secret_and_signature_version_are_bound()
    {
        Assert.IsFalse(PolarWebhook.Verify("wrong-fixture-secret", "evt_fixture-42", "1792861200", RawSignature, Body, Now));
        Assert.IsFalse(PolarWebhook.Verify("fixture-raw-secret", "evt_other", "1792861200", RawSignature, Body, Now));
        Assert.IsFalse(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature, [.. Body, (byte)' '], Now));
        Assert.IsFalse(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature.Replace("v1,", "v2,", StringComparison.Ordinal), Body, Now));
    }
    [TestMethod]
    public void Replay_window_is_bounded_in_both_directions_and_malformed_headers_fail_closed()
    {
        Assert.IsTrue(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature, Body, Now.AddSeconds(300)));
        Assert.IsTrue(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature, Body, Now.AddSeconds(-300)));
        Assert.IsFalse(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature, Body, Now.AddSeconds(301)));
        Assert.IsFalse(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature, Body, Now.AddSeconds(-301)));
        foreach (string timestamp in new[] { "", "-1", " 1792861200", "1792861200x", new string('9', 21) })
        {
            Assert.IsFalse(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", timestamp, RawSignature, Body, Now));
        }
        Assert.IsFalse(PolarWebhook.Verify("fixture-raw-secret", "evt_fixture-42", "1792861200", RawSignature, new byte[1024 * 1024 + 1], Now));
    }
}
