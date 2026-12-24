using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class BillingAdminHttpTests
{
    [TestMethod]
    public async Task Billing_reads_are_signed_filtered_and_do_not_return_merchant_credentials()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        string key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        string actor = Guid.NewGuid().ToString();
        await using var http = await DineHttpFixture.StartAsync(f.Organization, key);
        async Task<HttpResponseMessage> Send(string path, string method = "GET", string? body = null, bool tamper = false)
        {
            string timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture);
            string message = $"dine-management.read\n{actor}\n{timestamp}\nGET\n{path}";
            if (method == "POST")
            {
                message = $"dine-billing.write\n{actor}\n{timestamp}\nPOST\n{path}\n{Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(body ?? "")))}";
            }
            using var request = new HttpRequestMessage(new(method), path);
            request.Headers.Add("X-Dine-Actor", actor);
            request.Headers.Add("X-Dine-Time", timestamp);
            request.Headers.Add("X-Dine-Signature", Convert.ToHexString(HMACSHA256.HashData(Convert.FromBase64String(key), Encoding.UTF8.GetBytes(message))));
            if (body is not null)
            {
                request.Content = new StringContent(tamper ? body + " " : body, Encoding.UTF8, "application/json");
            }
            return await http.Client.SendAsync(request);
        }
        using var unsigned = await http.Client.GetAsync("/internal/admin/v1/dine/billing/settings");
        Assert.AreEqual(HttpStatusCode.Unauthorized, unsigned.StatusCode);
        using var settings = await Send("/internal/admin/v1/dine/billing/settings");
        Assert.AreEqual(HttpStatusCode.OK, settings.StatusCode);
        string data = await settings.Content.ReadAsStringAsync();
        Assert.IsFalse(data.Contains("AccessToken", StringComparison.Ordinal));
        Assert.IsFalse(data.Contains("WebhookSecret", StringComparison.Ordinal));
        using var free = await Send("/internal/admin/v1/dine/billing/subscriptions?tier=free");
        Assert.AreEqual(HttpStatusCode.OK, free.StatusCode);
        using var freeJson = JsonDocument.Parse(await free.Content.ReadAsStringAsync());
        Assert.IsTrue(freeJson.RootElement.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("organizationId").GetString() == f.Organization.ToString()));
        using var pro = await Send("/internal/admin/v1/dine/billing/subscriptions?tier=pro");
        Assert.AreEqual(HttpStatusCode.OK, pro.StatusCode);
        using var proJson = JsonDocument.Parse(await pro.Content.ReadAsStringAsync());
        Assert.IsFalse(proJson.RootElement.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("organizationId").GetString() == f.Organization.ToString()));
        var row = await f.Database.Workspaces.SingleAsync(x => x.OrganizationId == f.Organization);
        string path = "/internal/admin/v1/dine/billing/businesses/" + row.Id + "/commands";
        string body = new JsonObject { ["commandId"] = Guid.NewGuid().ToString(), ["action"] = "refund", ["token"] = "invalid", ["reason"] = "Synthetic test reason" }.ToJsonString();
        using var altered = await Send(path, "POST", body, true);
        Assert.AreEqual(HttpStatusCode.Unauthorized, altered.StatusCode);
        using var invalid = await Send(path, "POST", body);
        Assert.AreEqual(HttpStatusCode.Conflict, invalid.StatusCode);
    }
}
