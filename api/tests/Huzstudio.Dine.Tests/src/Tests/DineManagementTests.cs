using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Http;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class DineManagementTests
{
    [TestMethod]
    public void Signatures_and_cursors_are_bound_to_actor_request_and_expiry()
    {
        byte[] key = RandomNumberGenerator.GetBytes(32);
        var access = new DineManagementAccess(new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Management:DineSigningKey"] = Convert.ToBase64String(key) }).Build());
        var context = new DefaultHttpContext();
        context.Request.Method = "GET";
        context.Request.Path = "/internal/admin/v1/dine/businesses";
        context.Request.QueryString = new("?search=Test");
        string actor = Guid.NewGuid().ToString();
        var now = DateTimeOffset.UtcNow;
        string time = now.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture);
        context.Request.Headers["X-Dine-Actor"] = actor;
        context.Request.Headers["X-Dine-Time"] = time;
        context.Request.Headers["X-Dine-Signature"] = Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"dine-management.read\n{actor}\n{time}\nGET\n{context.Request.Path}{context.Request.QueryString}")));
        Assert.AreEqual(actor, access.Actor(context.Request, now));
        Assert.IsNull(access.Actor(context.Request, now.AddSeconds(31)));
        context.Request.QueryString = new("?search=Other");
        Assert.IsNull(access.Actor(context.Request, now));
        context.Request.QueryString = new("?search=Test");
        context.Request.Method = "POST";
        Assert.IsNull(access.Actor(context.Request, now));
        Guid id = Guid.NewGuid();
        string cursor = access.Cursor(id, actor, "Test", 25, false, now);
        Assert.AreEqual(id, access.ReadCursor(cursor, actor, "Test", 25, false, now));
        Assert.IsNull(access.ReadCursor(cursor, Guid.NewGuid().ToString(), "Test", 25, false, now));
        Assert.IsNull(access.ReadCursor(cursor, actor, "Other", 25, false, now));
        Assert.IsNull(access.ReadCursor(cursor, actor, "Test", 25, true, now));
        Assert.IsNull(access.ReadCursor(cursor, actor, "Test", 50, false, now));
        Assert.IsNull(access.ReadCursor(cursor, actor, "Test", 25, false, now.AddMinutes(16)));
        Assert.IsNull(access.ReadCursor(cursor + "a", actor, "Test", 25, false, now));
        Assert.IsNull(new DineManagementAccess(new ConfigurationBuilder().Build()).Actor(context.Request, now));
    }
    [TestMethod]
    [TestCategory("PostgreSQL")]
    public async Task Management_lists_searches_pages_and_details_without_private_settings()
    {
        await using var first = new DineDatabaseFixture();
        await first.InitializeAsync(false);
        await using var second = new DineDatabaseFixture();
        await second.InitializeAsync();
        string prefix = "AdminFixture" + Guid.NewGuid().ToString("N");
        var row = await first.Database.Workspaces.SingleAsync(x => x.OrganizationId == first.Organization);
        row.Settings = "{\"business_information\":{\"company_name\":\"" + prefix + " A\",\"contact_email\":\"private@example.invalid\"},\"onboarding_completed\":true,\"dine_subscription\":{\"plan\":\"monthly\",\"status\":\"past_due\",\"polar_customer_id\":\"secret-provider-id\"}}";
        var other = await second.Database.Workspaces.SingleAsync(x => x.OrganizationId == second.Organization);
        other.Settings = "{\"business_information\":{\"company_name\":\"" + prefix + " B\"}}";
        await first.Database.SaveChangesAsync();
        await second.Database.SaveChangesAsync();
        await first.MenuAsync();
        string key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)), actor = Guid.NewGuid().ToString();
        await using var http = await DineHttpFixture.StartAsync(first.Organization, key);
        using var unsigned = await http.Client.GetAsync("/internal/admin/v1/dine/businesses");
        Assert.AreEqual(HttpStatusCode.Unauthorized, unsigned.StatusCode);
        async Task<HttpResponseMessage> Get(string path)
        {
            var request = new HttpRequestMessage(HttpMethod.Get, path);
            string time = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture);
            request.Headers.Add("X-Dine-Actor", actor);
            request.Headers.Add("X-Dine-Time", time);
            request.Headers.Add("X-Dine-Signature", Convert.ToHexString(HMACSHA256.HashData(Convert.FromBase64String(key), Encoding.UTF8.GetBytes($"dine-management.read\n{actor}\n{time}\nGET\n{path}"))));
            return await http.Client.SendAsync(request);
        }
        string listPath = "/internal/admin/v1/dine/businesses?pageSize=1&search=" + prefix;
        using var response = await Get(listPath);
        Assert.AreEqual(HttpStatusCode.OK, response.StatusCode);
        string text = await response.Content.ReadAsStringAsync();
        Assert.IsFalse(text.Contains("private@example.invalid", StringComparison.Ordinal));
        Assert.IsFalse(text.Contains("secret-provider-id", StringComparison.Ordinal));
        using var json = JsonDocument.Parse(text);
        Assert.AreEqual(1, json.RootElement.GetProperty("items").GetArrayLength());
        string cursor = json.RootElement.GetProperty("nextCursor").GetString()!;
        using var next = await Get(listPath + "&cursor=" + Uri.EscapeDataString(cursor));
        Assert.AreEqual(HttpStatusCode.OK, next.StatusCode);
        using var nextJson = JsonDocument.Parse(await next.Content.ReadAsStringAsync());
        Assert.AreNotEqual(json.RootElement.GetProperty("items")[0].GetProperty("id").GetString(), nextJson.RootElement.GetProperty("items")[0].GetProperty("id").GetString());
        using var invalid = await Get(listPath + "&cursor=invalid");
        Assert.AreEqual(HttpStatusCode.BadRequest, invalid.StatusCode);
        using var wildcard = await Get("/internal/admin/v1/dine/businesses?search=" + prefix + "%25");
        Assert.AreEqual(HttpStatusCode.OK, wildcard.StatusCode);
        using var wildcardJson = JsonDocument.Parse(await wildcard.Content.ReadAsStringAsync());
        Assert.AreEqual(0, wildcardJson.RootElement.GetProperty("items").GetArrayLength());
        using var badSize = await Get("/internal/admin/v1/dine/businesses?pageSize=101");
        Assert.AreEqual(HttpStatusCode.BadRequest, badSize.StatusCode);
        using var detail = await Get("/internal/admin/v1/dine/businesses/" + row.Id);
        Assert.AreEqual(HttpStatusCode.OK, detail.StatusCode);
        using var details = JsonDocument.Parse(await detail.Content.ReadAsStringAsync());
        Assert.AreEqual(1, details.RootElement.GetProperty("menus").GetArrayLength());
        var issues = details.RootElement.GetProperty("business").GetProperty("issues").EnumerateArray().Select(x => x.GetString()).ToArray();
        CollectionAssert.Contains(issues, "payment_attention");
        CollectionAssert.Contains(issues, "no_active_domain");
        CollectionAssert.Contains(issues, "no_published_menu");
        using var issuePage = await Get("/internal/admin/v1/dine/issues?search=" + prefix);
        Assert.AreEqual(HttpStatusCode.OK, issuePage.StatusCode);
        using var missing = await Get("/internal/admin/v1/dine/businesses/" + Guid.NewGuid());
        Assert.AreEqual(HttpStatusCode.NotFound, missing.StatusCode);
    }
}
