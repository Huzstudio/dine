using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class HttpBoundaryTests
{
    [TestMethod]
    public async Task Organization_resources_enforce_verified_product_scope_and_current_platform_access_on_every_request()
    {
        await using var database = new DineDatabaseFixture();
        await database.InitializeAsync();
        await using var api = await DineHttpFixture.StartAsync(database.Organization);
        string path = "/dine/v1/organizations/" + database.Organization + "/workspace";
        using var first = await api.Client.GetAsync(path);
        Assert.AreEqual(HttpStatusCode.OK, first.StatusCode);
        var body = await first.Content.ReadFromJsonAsync<JsonObject>();
        Assert.IsNotNull(body?["businessRevision"]);
        Assert.IsNull(body?["business_revision"]);
        int calls = api.Platform.Calls;
        api.Platform.Enabled = false;
        using var revoked = await api.Client.GetAsync(path);
        Assert.AreEqual(HttpStatusCode.NotFound, revoked.StatusCode);
        Assert.IsTrue(api.Platform.Calls > calls);
        api.Platform.Enabled = true;
        using var cross = await api.Client.GetAsync("/dine/v1/organizations/" + Guid.NewGuid() + "/workspace");
        Assert.AreEqual(HttpStatusCode.NotFound, cross.StatusCode);
        api.Client.DefaultRequestHeaders.Authorization = new("Bearer", "synthetic-account");
        using var wrongScope = await api.Client.GetAsync(path);
        Assert.AreEqual(HttpStatusCode.Forbidden, wrongScope.StatusCode);
        api.Client.DefaultRequestHeaders.Authorization = null;
        using var anonymous = await api.Client.GetAsync(path);
        Assert.AreEqual(HttpStatusCode.Unauthorized, anonymous.StatusCode);
    }
    [TestMethod]
    public async Task Read_only_members_cannot_write_and_wire_validation_stale_conflicts_have_safe_problem_details()
    {
        await using var database = new DineDatabaseFixture();
        await database.InitializeAsync();
        await using var api = await DineHttpFixture.StartAsync(database.Organization);
        string prefix = "/dine/v1/organizations/" + database.Organization;
        api.Platform.CanWrite = false;
        using var denied = await api.Client.PostAsJsonAsync(prefix + "/menus", new
        {
            name = "Denied"
        });
        Assert.AreEqual(HttpStatusCode.NotFound, denied.StatusCode);
        api.Platform.CanWrite = true;
        using var invalid = await api.Client.PostAsJsonAsync(prefix + "/menus", new
        {
            name = "A",
            ownerId = Guid.NewGuid()
        });
        Assert.AreEqual(HttpStatusCode.BadRequest, invalid.StatusCode);
        var problem = await invalid.Content.ReadFromJsonAsync<JsonObject>();
        Assert.AreEqual("validation_failed", problem?["code"]?.GetValue<string>());
        Assert.AreEqual(invalid.Headers.GetValues("X-Trace-Id").Single(), problem?["traceId"]?.GetValue<string>());
        using var created = await api.Client.PostAsJsonAsync(prefix + "/menus", new
        {
            name = "Yeni Menü"
        });
        Assert.AreEqual(HttpStatusCode.Created, created.StatusCode);
        var menu = await created.Content.ReadFromJsonAsync<JsonObject>();
        string id = menu!["id"]!.GetValue<string>(), stamp = menu["updatedAt"]!.GetValue<string>();
        using var saved = await api.Client.PutAsJsonAsync(prefix + "/menus/" + id, new
        {
            name = "Edited",
            expectedUpdatedAt = stamp
        });
        Assert.AreEqual(HttpStatusCode.OK, saved.StatusCode);
        using var stale = await api.Client.PutAsJsonAsync(prefix + "/menus/" + id, new
        {
            name = "Overwrite",
            expectedUpdatedAt = stamp
        });
        Assert.AreEqual(HttpStatusCode.Conflict, stale.StatusCode);
        string text = await stale.Content.ReadAsStringAsync();
        Assert.IsFalse(text.Contains("Overwrite", StringComparison.Ordinal));
        Assert.IsFalse(text.Contains("SELECT", StringComparison.Ordinal));
    }
    [TestMethod]
    public async Task Unsupported_accept_does_not_get_html_or_problem_body_and_get_workspace_never_provisions()
    {
        await using var database = new DineDatabaseFixture();
        await using var api = await DineHttpFixture.StartAsync(database.Organization);
        string path = "/dine/v1/organizations/" + database.Organization + "/workspace";
        using var response = await api.Client.GetAsync(path);
        Assert.AreEqual(HttpStatusCode.NotFound, response.StatusCode);
        Assert.AreEqual(0, database.Database.Workspaces.Count());
        using var request = new HttpRequestMessage(HttpMethod.Get, path);
        request.Headers.Accept.ParseAdd("text/html");
        using var unsupported = await api.Client.SendAsync(request);
        Assert.AreEqual(HttpStatusCode.NotFound, unsupported.StatusCode);
        Assert.AreEqual(0, (await unsupported.Content.ReadAsByteArrayAsync()).Length);
        using var initialize = await api.Client.PostAsJsonAsync(path, new
        {
        });
        Assert.AreEqual(HttpStatusCode.OK, initialize.StatusCode);
    }
}
