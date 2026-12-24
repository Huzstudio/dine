using System.Net;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class PolarInvoiceTransportTests
{
    [TestMethod]
    [DataRow("127.0.0.1", false)]
    [DataRow("10.1.2.3", false)]
    [DataRow("172.16.0.1", false)]
    [DataRow("172.31.255.254", false)]
    [DataRow("192.168.1.1", false)]
    [DataRow("169.254.169.254", false)]
    [DataRow("100.64.0.1", false)]
    [DataRow("100.127.255.254", false)]
    [DataRow("0.0.0.0", false)]
    [DataRow("192.0.2.1", false)]
    [DataRow("198.18.0.1", false)]
    [DataRow("198.51.100.1", false)]
    [DataRow("203.0.113.1", false)]
    [DataRow("224.0.0.1", false)]
    [DataRow("255.255.255.255", false)]
    [DataRow("8.8.8.8", true)]
    [DataRow("1.1.1.1", true)]
    [DataRow("172.32.0.1", true)]
    [DataRow("100.128.0.1", true)]
    [DataRow("::", false)]
    [DataRow("::1", false)]
    [DataRow("fe80::1", false)]
    [DataRow("fc00::1", false)]
    [DataRow("ff02::1", false)]
    [DataRow("2001:db8::1", false)]
    [DataRow("::ffff:127.0.0.1", false)]
    [DataRow("::ffff:10.1.2.3", false)]
    [DataRow("::ffff:169.254.169.254", false)]
    [DataRow("::ffff:8.8.8.8", true)]
    [DataRow("2606:4700:4700::1111", true)]
    [DataRow("2001:4860:4860::8888", true)]
    public void Invoice_addresses_reject_private_metadata_special_and_mapped_private_targets(string value, bool expected)
    {
        Assert.AreEqual(expected, PolarInvoiceTransport.IsPublicAddress(IPAddress.Parse(value)));
    }

    [TestMethod]
    public void Dedicated_invoice_transport_cannot_follow_redirects_reuse_cookies_or_leave_connections_unbounded()
    {
        using var handler = PolarInvoiceTransport.Create();
        Assert.IsFalse(handler.AllowAutoRedirect);
        Assert.IsFalse(handler.UseCookies);
        Assert.AreEqual(TimeSpan.FromSeconds(1), handler.ConnectTimeout);
        Assert.IsTrue(handler.MaxConnectionsPerServer <= 8);
        Assert.IsNotNull(handler.ConnectCallback);
    }
}
