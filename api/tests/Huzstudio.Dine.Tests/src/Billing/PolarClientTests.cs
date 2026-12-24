using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class PolarClientTests
{
    [TestMethod]
    public async Task Origin_version_and_customer_portal_credentials_are_explicit_and_cannot_leak_to_another_origin()
    {
        using var handler = new BillingHttpHandler();
        handler.Json(new()
        {
            ["ok"] = true
        });
        handler.Json(new()
        {
            ["ok"] = true
        });
        using var http = new HttpClient(handler);
        var client = new PolarClient(http, BillingTestData.Options);
        await client.SendAsync(HttpMethod.Get, "/v1/subscriptions/" + BillingTestData.Subscription, null, CancellationToken.None);
        await client.SendAsync(HttpMethod.Get, "/v1/customer-portal/orders/", null, CancellationToken.None, "Synthetic-portal-token");
        Assert.AreEqual("https://sandbox-api.polar.sh", handler.Requests[0].Uri.GetLeftPart(UriPartial.Authority));
        Assert.AreEqual("2026-10", handler.Requests[0].Version);
        Assert.AreEqual("Bearer Synthetic-merchant-credential", handler.Requests[0].Authorization);
        Assert.AreEqual("Bearer Synthetic-portal-token", handler.Requests[1].Authorization);
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => client.SendAsync(HttpMethod.Get, "https://untrusted.example/v1/orders", null, CancellationToken.None));
        Assert.AreEqual(400, fault.Status);
        Assert.AreEqual(2, handler.Requests.Count);
        Assert.AreEqual("https://api.polar.sh/", (BillingTestData.Options with
        {
            Environment = "production"
        }).ApiOrigin.AbsoluteUri);
    }
    [TestMethod]
    public async Task Oversized_malformed_redirected_and_non_json_provider_responses_fail_closed()
    {
        foreach (var response in new[]
        {
            new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(new string('x', 1024 * 1024 + 1), Encoding.UTF8, "application/json") },
            new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("not-json", Encoding.UTF8, "application/json") },
            new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{}", Encoding.UTF8, "text/html") },
            new HttpResponseMessage(HttpStatusCode.Redirect) { Content = new StringContent("redirect") }
        })
        {
            using var handler = new BillingHttpHandler();
            handler.Replies.Enqueue(_ => response);
            using var http = new HttpClient(handler);
            var client = new PolarClient(http, BillingTestData.Options);
            var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => client.SendAsync(HttpMethod.Get, "/v1/products/" + BillingTestData.Annual, null, CancellationToken.None));
            Assert.AreEqual(503, fault.Status);
            Assert.AreEqual("dine.billing_unavailable", fault.Code);
            Assert.AreEqual(1, handler.Requests.Count);
        }
    }
    [TestMethod]
    public async Task Missing_scope_is_distinct_from_provider_outage_and_does_not_expose_provider_text()
    {
        using var handler = new BillingHttpHandler();
        handler.Json(new()
        {
            ["error"] = "insufficient_scope",
            ["error_description"] = "Synthetic private diagnostic"
        }, HttpStatusCode.Forbidden);
        handler.Json(new()
        {
            ["error"] = "other_error"
        }, HttpStatusCode.Forbidden);
        using var http = new HttpClient(handler);
        var client = new PolarClient(http, BillingTestData.Options);
        var missing = await Assert.ThrowsExactlyAsync<DineFault>(() => client.SendAsync(HttpMethod.Get, "/v1/orders/?limit=1", null, CancellationToken.None));
        Assert.AreEqual("dine.billing_permission_missing", missing.Code);
        Assert.IsFalse(missing.Message.Contains("Synthetic"));
        var unavailable = await Assert.ThrowsExactlyAsync<DineFault>(() => client.SendAsync(HttpMethod.Get, "/v1/orders/?limit=1", null, CancellationToken.None));
        Assert.AreEqual("dine.billing_unavailable", unavailable.Code);
    }
    [TestMethod]
    public async Task Provider_not_found_and_unconfigured_live_checkout_are_distinct_from_success()
    {
        using var handler = new BillingHttpHandler();
        handler.Json(new(), HttpStatusCode.NotFound);
        using var http = new HttpClient(handler);
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => new PolarClient(http, BillingTestData.Options).Subscription(BillingTestData.Subscription, CancellationToken.None));
        Assert.AreEqual(404, fault.Status);
        Assert.ThrowsExactly<DineFault>(() => (BillingTestData.Options with { Environment = "production", LiveCheckoutEnabled = false }).RequireSales());
        Assert.ThrowsExactly<DineFault>(() => PolarClient.Id("../foreign"));
    }
}
