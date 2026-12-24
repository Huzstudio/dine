using System.Net;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class BillingWebhookHistoryTests
{
    [TestMethod]
    public async Task Only_verified_deliveries_are_recorded_and_provider_failures_keep_a_safe_outcome()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        using var handler = new BillingHttpHandler();
        await using var http = await DineHttpFixture.StartAsync(f.Organization, configure: services =>
        {
            services.AddSingleton(BillingTestData.Options);
            services.AddSingleton(new PolarClient(new HttpClient(handler, false), BillingTestData.Options));
        });
        async Task<HttpResponseMessage> Deliver(string payload, bool signed)
        {
            string timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture);
            string id = "event-" + Guid.NewGuid();
            using var request = new HttpRequestMessage(HttpMethod.Post, "/dine/v1/billing/webhook");
            request.Content = new StringContent(payload, Encoding.UTF8, "application/json");
            request.Headers.Add("webhook-id", id);
            request.Headers.Add("webhook-timestamp", timestamp);
            request.Headers.Add("webhook-signature", signed ? "v1," + Convert.ToBase64String(HMACSHA256.HashData(Encoding.UTF8.GetBytes(BillingTestData.Options.WebhookSecret), Encoding.UTF8.GetBytes(id + "." + timestamp + "." + payload))) : "v1,invalid");
            return await http.Client.SendAsync(request);
        }
        int before = await f.Database.Events.CountAsync(x => x.Operation == "billing_webhook");
        using var invalid = await Deliver("{\"type\":\"order.paid\"}", false);
        Assert.AreEqual(HttpStatusCode.Forbidden, invalid.StatusCode);
        Assert.AreEqual(before, await f.Database.Events.CountAsync(x => x.Operation == "billing_webhook"));
        using var ignored = await Deliver("{\"type\":\"order.paid\"}", true);
        Assert.AreEqual(HttpStatusCode.Accepted, ignored.StatusCode);
        Assert.AreEqual(before + 1, await f.Database.Events.CountAsync(x => x.Operation == "billing_webhook"));
        handler.Replies.Enqueue(_ => throw new HttpRequestException("synthetic provider outage"));
        using var failure = await Deliver("{\"type\":\"subscription.updated\",\"timestamp\":\"2026-10-26T00:00:00Z\",\"data\":{\"id\":\"" + BillingTestData.Subscription + "\"}}", true);
        Assert.AreEqual(HttpStatusCode.ServiceUnavailable, failure.StatusCode);
        Assert.IsTrue(await f.Database.Events.AnyAsync(x => x.Operation == "billing_webhook" && x.Code == "failed"));
        Assert.IsFalse(await f.Database.Events.AnyAsync(x => x.Operation == "billing_webhook" && x.Code.Contains("synthetic")));
    }
}
