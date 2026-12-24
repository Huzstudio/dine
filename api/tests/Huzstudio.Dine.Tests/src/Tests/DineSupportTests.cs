using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class DineSupportTests
{
    [TestMethod]
    public async Task Remote_support_is_scoped_versioned_signed_audited_and_replay_safe()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        var product = await f.ProductAsync(menu, category);
        var initialDraft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(initialDraft, "source_token"), 0, CancellationToken.None);
        string key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)), actor = Guid.NewGuid().ToString();
        await using var http = await DineHttpFixture.StartAsync(f.Organization, key);
        string prefix = "/internal/admin/v1/dine/support/" + f.Organization;
        async Task<HttpResponseMessage> Send(string method, string suffix, JsonObject? input = null, Guid? command = null, string? target = null, bool tamper = false)
        {
            string path = (target ?? prefix) + suffix;
            byte[] body = input is null ? [] : Encoding.UTF8.GetBytes(input.ToJsonString());
            using var request = new HttpRequestMessage(new(method), path);
            string time = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture);
            string id = method == "GET" ? "" : (command ?? Guid.NewGuid()).ToString();
            string reason = method == "GET" ? "" : Convert.ToBase64String(Encoding.UTF8.GetBytes("Synthetic support test"));
            string message = DineSupportSecurity.Message(actor, time, method, path, id, reason, body);
            request.Headers.Add("X-Dine-Actor", actor);
            request.Headers.Add("X-Dine-Time", time);
            request.Headers.Add("X-Dine-Command", id);
            request.Headers.Add("X-Dine-Reason", reason);
            request.Headers.Add("X-Dine-Signature", Convert.ToHexString(HMACSHA256.HashData(Convert.FromBase64String(key), Encoding.UTF8.GetBytes(message))));
            if (input is not null)
            {
                request.Content = new ByteArrayContent(tamper ? Encoding.UTF8.GetBytes("{}") : body);
                request.Content.Headers.ContentType = new("application/json");
            }
            return await http.Client.SendAsync(request);
        }
        using var unsigned = await http.Client.GetAsync(prefix + "/workspace");
        Assert.AreEqual(HttpStatusCode.Unauthorized, unsigned.StatusCode);
        using var workspace = await Send("GET", "/workspace");
        workspace.EnsureSuccessStatusCode();
        var original = JsonNode.Parse(await workspace.Content.ReadAsStringAsync())!.AsObject();
        var update = new JsonObject { ["business_information"] = new JsonObject { ["company_name"] = "Updated by support", ["contact_phone"] = "+905551234567" }, ["expected_revision"] = original["businessRevision"]!.DeepClone() };
        Guid command = Guid.NewGuid();
        using var changed = await Send("PUT", "/workspace", update, command);
        changed.EnsureSuccessStatusCode();
        using var replay = await Send("PUT", "/workspace", update, command);
        replay.EnsureSuccessStatusCode();
        Assert.IsTrue(JsonNode.Parse(await replay.Content.ReadAsStringAsync())!["replayed"]!.GetValue<bool>());
        using var mismatch = await Send("PUT", "/workspace", new JsonObject(), command);
        Assert.AreEqual(HttpStatusCode.Conflict, mismatch.StatusCode);
        using var tampered = await Send("PUT", "/workspace", update, tamper: true);
        Assert.AreEqual(HttpStatusCode.Unauthorized, tampered.StatusCode);
        using var stale = await Send("PUT", "/workspace", update);
        Assert.AreEqual(HttpStatusCode.Conflict, stale.StatusCode);
        using var editor = await Send("GET", "/menus/" + menu + "/editor");
        editor.EnsureSuccessStatusCode();
        var tree = JsonNode.Parse(await editor.Content.ReadAsStringAsync())!["tree"]!.AsObject();
        Assert.IsNotNull(tree["categories"]![0]!["updated_at"]);
        var data = new JsonObject { ["data"] = new JsonObject { ["category_id"] = category.ToString(), ["name"] = "Support coffee", ["price_minor"] = 15000, ["is_visible"] = false }, ["expected_updated_at"] = product["updated_at"]!.DeepClone() };
        using var saved = await Send("PUT", "/menus/" + menu + "/products/" + product["id"]!.GetValue<string>(), data);
        saved.EnsureSuccessStatusCode();
        using var full = await Send("GET", "/menus/" + menu + "/editor");
        full.EnsureSuccessStatusCode();
        var hidden = JsonNode.Parse(await full.Content.ReadAsStringAsync())!["tree"]!["categories"]![0]!["products"]![0]!;
        Assert.AreEqual("Support coffee", hidden["name"]!.GetValue<string>());
        Assert.IsFalse(hidden["is_visible"]!.GetValue<bool>());
        var published = await f.Database.Publications.AsNoTracking().SingleAsync(x => x.MenuId == menu);
        Assert.AreEqual(1, published.Revision);
        Assert.AreEqual("Kahve", JsonData.Object(published.Snapshot)["categories"]![0]!["products"]![0]!["name"]!.GetValue<string>());
        using var outside = await Send("GET", "/menus/" + menu + "/editor", target: "/internal/admin/v1/dine/support/" + Guid.NewGuid());
        Assert.AreEqual(HttpStatusCode.NotFound, outside.StatusCode);
        using var note = await Send("POST", "/support-notes", new JsonObject { ["text"] = "Synthetic support note" });
        note.EnsureSuccessStatusCode();
        using var notes = await Send("GET", "/support-notes");
        notes.EnsureSuccessStatusCode();
        var entry = JsonNode.Parse(await notes.Content.ReadAsStringAsync())![0]!;
        using var resolved = await Send("PUT", "/support-notes/" + entry["id"]!.GetValue<string>(), new JsonObject { ["version"] = entry["version"]!.DeepClone(), ["resolved"] = true });
        resolved.EnsureSuccessStatusCode();
        var at = new DateTimeOffset(DateTime.UtcNow.Date.AddDays(-1).AddHours(22), TimeSpan.Zero);
        var restaurant = await f.Database.Workspaces.Where(x => x.OrganizationId == f.Organization).Select(x => x.Id).SingleAsync();
        f.Database.Add(new MenuVisitRow { RestaurantId = restaurant, MenuId = menu, Visitor = new string('a', 64), CreatedAt = at });
        f.Database.Add(new MenuVisitRow { RestaurantId = restaurant, MenuId = menu, Visitor = new string('a', 64), CreatedAt = at.AddMinutes(1) });
        await f.Database.SaveChangesAsync();
        using var analytics = await Send("GET", "/analytics");
        analytics.EnsureSuccessStatusCode();
        var statistics = JsonNode.Parse(await analytics.Content.ReadAsStringAsync())!;
        Assert.AreEqual(1, statistics["visitors"]!.GetValue<int>());
        Assert.AreEqual(2, statistics["lastWeek"]!.GetValue<int>());
        Assert.AreEqual(DateOnly.FromDateTime(at.AddHours(3).Date).ToString("yyyy-MM-dd"), statistics["daily"]![0]!["day"]!.GetValue<string>());
        using var assets = await Send("GET", "/assets?page=1");
        assets.EnsureSuccessStatusCode();
        using var history = await Send("GET", "/support-history");
        history.EnsureSuccessStatusCode();
        var audit = JsonNode.Parse(await history.Content.ReadAsStringAsync())!.AsArray();
        Assert.IsTrue(audit.Any(x => x!["actor"]!.GetValue<string>() == actor && x["reason"]!.GetValue<string>() == "Synthetic support test" && x["status"]!.GetValue<string>() == "completed"));
        Assert.AreEqual(1, await f.Database.Set<DineSupportCommand>().CountAsync(x => x.Id == command));
        await f.Database.Set<DineSupportCommand>().Where(x => x.OrganizationId == f.Organization).ExecuteDeleteAsync();
        await f.Database.Set<MenuVisitRow>().Where(x => x.RestaurantId == restaurant).ExecuteDeleteAsync();
        await f.Database.Set<DineSupportNote>().Where(x => x.OrganizationId == f.Organization).ExecuteDeleteAsync();
    }
}
