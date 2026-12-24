using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class MenuVisitTests
{
    [TestMethod]
    public void Ingestion_requires_a_signed_body_fresh_timestamp_and_independent_key()
    {
        byte[] key = RandomNumberGenerator.GetBytes(32);
        var security = new MenuVisitSecurity(new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Visits:IngestionKey"] = Convert.ToBase64String(key), ["Management:DineSigningKey"] = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)) }).Build());
        var context = new DefaultHttpContext();
        var now = DateTimeOffset.UtcNow;
        string time = now.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture), body = "{}";
        context.Request.Headers["X-Visit-Time"] = time;
        context.Request.Headers["X-Visit-Signature"] = Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"menu-visit.write\n{time}\n{body}")));
        Assert.IsTrue(security.Ingestion(context.Request, body, now));
        Assert.IsFalse(security.Ingestion(context.Request, "{\"visitor\":\"spoofed\"}", now));
        Assert.IsFalse(security.Ingestion(context.Request, body, now.AddSeconds(31)));
        Assert.IsFalse(security.Ingestion(context.Request, body, now.AddSeconds(-6)));
        Assert.IsFalse(new MenuVisitSecurity(new ConfigurationBuilder().Build()).Ingestion(context.Request, body, now));
        string token = security.Token("bound-filter-and-actor");
        Assert.AreEqual("bound-filter-and-actor", security.ReadToken(token));
        Assert.IsNull(security.ReadToken(token + "x"));
    }
    [TestMethod]
    [TestCategory("PostgreSQL")]
    public async Task Visits_are_idempotent_scoped_and_pruned_without_losing_lifetime_counts()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        await f.ProductAsync(menu, category);
        var draft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(draft, "source_token"), 0, CancellationToken.None);
        var domain = await f.Database.Domains.SingleAsync(x => x.OrganizationId == f.Organization);
        string hostname = new Uri(domain.VerifiedPlatformUrl!).Host;
        var service = new MenuVisitService(f.Database, new PublicService(f.Database, new AllowedPublicationAccess()));
        var input = new MenuVisitInput(Guid.NewGuid(), hostname, menu, Guid.NewGuid(), "Mozilla/5.0 (iPhone) AppleWebKit Safari/604.1 Mobile");
        Assert.IsTrue(await service.RecordAsync(input, CancellationToken.None));
        Assert.IsTrue(await service.RecordAsync(input, CancellationToken.None));
        Assert.IsTrue(await service.RecordAsync(input with
        {
            Id = Guid.NewGuid()
        }, CancellationToken.None));
        Assert.IsFalse(await service.RecordAsync(input with
        {
            Id = Guid.NewGuid(),
            MenuId = Guid.NewGuid()
        }, CancellationToken.None));
        Assert.IsFalse(await service.RecordAsync(input with
        {
            Id = Guid.NewGuid(),
            Hostname = "unknown-dine.huzstudio.com"
        }, CancellationToken.None));
        Assert.AreEqual(2L, (await f.Database.Set<MenuVisitTotal>().SingleAsync(x => x.MenuId == menu)).Count);
        var concurrent = input with
        {
            Id = Guid.NewGuid()
        };
        await Task.WhenAll(Enumerable.Range(0, 4).Select(async _ =>
        {
            await using var db = new DineDbContext(f.Options);
            var recorder = new MenuVisitService(db, new PublicService(db, new AllowedPublicationAccess()));
            Assert.IsTrue(await recorder.RecordAsync(concurrent, CancellationToken.None));
        }));
        Assert.AreEqual(3L, (await f.Database.Set<MenuVisitTotal>().AsNoTracking().SingleAsync(x => x.MenuId == menu)).Count);
        var rows = await f.Database.Set<MenuVisitRow>().Where(x => x.MenuId == menu).ToArrayAsync();
        Assert.AreEqual(3, rows.Length);
        Assert.AreEqual(rows[0].Visitor, rows[1].Visitor);
        Assert.AreNotEqual(input.Visitor.ToString(), rows[0].Visitor);
        Assert.AreEqual("mobile", rows[0].Device);
        Assert.AreEqual("iOS", rows[0].Os);
        rows[0].CreatedAt = DateTimeOffset.UtcNow.AddDays(-31);
        await f.Database.SaveChangesAsync();
        await MenuVisitService.PruneAsync(f.Database, DateTimeOffset.UtcNow, CancellationToken.None);
        Assert.AreEqual(2, await f.Database.Set<MenuVisitRow>().CountAsync(x => x.MenuId == menu));
        Assert.AreEqual(3L, (await f.Database.Set<MenuVisitTotal>().AsNoTracking().SingleAsync(x => x.MenuId == menu)).Count);
        string key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)), actor = Guid.NewGuid().ToString();
        await using var http = await DineHttpFixture.StartAsync(f.Organization, key);
        async Task<HttpResponseMessage> Get(string path)
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, path);
            string at = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture);
            request.Headers.Add("X-Dine-Actor", actor);
            request.Headers.Add("X-Dine-Time", at);
            request.Headers.Add("X-Dine-Signature", Convert.ToHexString(HMACSHA256.HashData(Convert.FromBase64String(key), Encoding.UTF8.GetBytes($"dine-management.read\n{actor}\n{at}\nGET\n{path}"))));
            return await http.Client.SendAsync(request);
        }
        using var unsigned = await http.Client.GetAsync("/internal/admin/v1/dine/visits");
        Assert.AreEqual(HttpStatusCode.Unauthorized, unsigned.StatusCode);
        string path = "/internal/admin/v1/dine/visits?restaurantId=" + domain.RestaurantId;
        using var response = await Get(path);
        Assert.AreEqual(HttpStatusCode.OK, response.StatusCode);
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.AreEqual(2, json.RootElement.GetProperty("items").GetArrayLength());
        Assert.AreEqual(2L, json.RootElement.GetProperty("items")[0].GetProperty("visitorCount").GetInt64());
        Assert.AreEqual("Synthetic café", json.RootElement.GetProperty("items")[0].GetProperty("businessName").GetString());
        Assert.IsFalse(json.RootElement.GetProperty("items")[0].TryGetProperty("ip", out _));
        using var bad = await Get(path + "&cursor=bad");
        Assert.AreEqual(HttpStatusCode.BadRequest, bad.StatusCode);
        using var firstPage = await Get(path + "&pageSize=1");
        firstPage.EnsureSuccessStatusCode();
        using var firstJson = JsonDocument.Parse(await firstPage.Content.ReadAsStringAsync());
        string cursor = firstJson.RootElement.GetProperty("nextCursor").GetString()!;
        using var nextPage = await Get(path + "&pageSize=1&cursor=" + Uri.EscapeDataString(cursor));
        nextPage.EnsureSuccessStatusCode();
        using var nextJson = JsonDocument.Parse(await nextPage.Content.ReadAsStringAsync());
        Assert.AreNotEqual(firstJson.RootElement.GetProperty("items")[0].GetProperty("id").GetString(), nextJson.RootElement.GetProperty("items")[0].GetProperty("id").GetString());
        using var wrongFilter = await Get(path + "&pageSize=1&device=mobile&cursor=" + Uri.EscapeDataString(cursor));
        Assert.AreEqual(HttpStatusCode.BadRequest, wrongFilter.StatusCode);
        using var invalidSize = await Get(path + "&pageSize=101");
        Assert.AreEqual(HttpStatusCode.BadRequest, invalidSize.StatusCode);
        using var total = await Get("/internal/admin/v1/dine/visit-totals?menuId=" + menu);
        Assert.AreEqual(HttpStatusCode.OK, total.StatusCode);
        using var totals = JsonDocument.Parse(await total.Content.ReadAsStringAsync());
        Assert.AreEqual(3L, totals.RootElement.GetProperty("items")[0].GetProperty("count").GetInt64());
        var summary = totals.RootElement.GetProperty("items")[0];
        Assert.AreEqual(1, summary.GetProperty("visitorCount").GetInt32());
        Assert.AreEqual(rows.Max(x => x.CreatedAt), summary.GetProperty("lastVisitedAt").GetDateTimeOffset());
        using var scoped = await Get(path + "&menuId=" + Guid.NewGuid());
        scoped.EnsureSuccessStatusCode();
        using var scopedJson = JsonDocument.Parse(await scoped.Content.ReadAsStringAsync());
        Assert.AreEqual(0, scopedJson.RootElement.GetProperty("items").GetArrayLength());
        await f.Database.Set<MenuVisitRow>().Where(x => x.MenuId == menu).ExecuteDeleteAsync();
        using var expired = await Get("/internal/admin/v1/dine/visit-totals?menuId=" + menu);
        expired.EnsureSuccessStatusCode();
        using var expiredJson = JsonDocument.Parse(await expired.Content.ReadAsStringAsync());
        var expiredSummary = expiredJson.RootElement.GetProperty("items")[0];
        Assert.AreEqual(0, expiredSummary.GetProperty("visitorCount").GetInt32());
        Assert.AreEqual(JsonValueKind.Null, expiredSummary.GetProperty("lastVisitedAt").ValueKind);
        Assert.AreEqual(3L, expiredSummary.GetProperty("count").GetInt64());
        await f.Database.Set<MenuVisitTotal>().Where(x => x.MenuId == menu).ExecuteDeleteAsync();
    }
}
