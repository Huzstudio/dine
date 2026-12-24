using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class BillingAdministrationTests
{
    private static async Task<WorkspaceRow> Seed(DineDatabaseFixture f, JsonObject subscription)
    {
        var row = await f.Database.Workspaces.SingleAsync(x => x.OrganizationId == f.Organization);
        var settings = JsonData.Object(row.Settings);
        settings["dine_subscription"] = BillingProjection.Snapshot(subscription, BillingTestData.Options);
        row.Settings = settings.ToJsonString();
        await f.Database.SaveChangesAsync();
        return row;
    }
    private static BillingAdminService Service(DineDatabaseFixture f, BillingHttpHandler handler) => new(f.Database, new PolarClient(new HttpClient(handler, false), BillingTestData.Options), BillingTestData.Options, new EphemeralDataProtectionProvider());
    private static string Token(object quote) => JsonSerializer.SerializeToNode(quote, new JsonSerializerOptions(JsonSerializerDefaults.Web))!["token"]!.GetValue<string>();
    [TestMethod]
    public async Task Configured_token_does_not_claim_missing_provider_permissions_are_healthy()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        using var handler = new BillingHttpHandler();
        handler.Json(new()
        {
            ["error"] = "insufficient_scope"
        }, System.Net.HttpStatusCode.Forbidden);
        handler.Json(new()
        {
            ["items"] = new JsonArray()
        });
        handler.Json(new()
        {
            ["error"] = "insufficient_scope"
        }, System.Net.HttpStatusCode.Forbidden);
        var payload = JsonSerializer.SerializeToNode(await Service(f, handler).Settings(CancellationToken.None), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
        Assert.IsTrue(payload["configured"]!.GetValue<bool>());
        Assert.AreEqual("missing_permission", payload["ordersReadAccess"]!.GetValue<string>());
        Assert.AreEqual("available", payload["subscriptionsReadAccess"]!.GetValue<string>());
        Assert.AreEqual("missing_permission", payload["refundsReadAccess"]!.GetValue<string>());
        Assert.IsTrue(handler.Requests.All(x => x.Method == "GET"));
    }
    [TestMethod]
    public async Task Cancel_is_reserved_audited_and_exact_replay_does_not_call_provider_twice()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var current = BillingTestData.CurrentSubscription(f.Organization);
        var row = await Seed(f, current);
        using var handler = new BillingHttpHandler();
        var service = Service(f, handler);
        string actor = Guid.NewGuid().ToString();
        handler.Json(current);
        string token = Token(await service.Preview(row.Id, actor, "cancel-renewal", null, null, null, CancellationToken.None));
        handler.Json(current);
        var updated = current.DeepClone().AsObject();
        updated["cancel_at_period_end"] = true;
        handler.Json(updated);
        var request = new BillingAdminRequest(Guid.NewGuid(), "cancel-renewal", token, "Customer requested cancellation");
        var result = await service.Execute(row.Id, actor, request, CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        Assert.AreEqual(3, handler.Requests.Count);
        _ = await service.Execute(row.Id, actor, request, CancellationToken.None);
        Assert.AreEqual(3, handler.Requests.Count);
        f.Database.ChangeTracker.Clear();
        var settings = JsonData.Object((await f.Database.Workspaces.SingleAsync(x => x.Id == row.Id)).Settings);
        Assert.IsNull(settings["billing_admin_pending"]);
        Assert.IsTrue(WorkspaceData.Paid(settings));
        Assert.AreEqual("cancel", PolarData.Text(JsonData.Obj(settings["dine_subscription"]!["scheduled_change"]), "action"));
        var changed = await Assert.ThrowsExactlyAsync<DineFault>(() => service.Execute(row.Id, actor, request with { Reason = "Changed reason" }, CancellationToken.None));
        Assert.AreEqual(409, changed.Status);
    }
    [TestMethod]
    public async Task Successful_http_response_without_requested_change_remains_unknown()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var current = BillingTestData.CurrentSubscription(f.Organization);
        var row = await Seed(f, current);
        using var handler = new BillingHttpHandler();
        var service = Service(f, handler);
        string actor = Guid.NewGuid().ToString();
        handler.Json(current);
        string token = Token(await service.Preview(row.Id, actor, "cancel-renewal", null, null, null, CancellationToken.None));
        handler.Json(current);
        handler.Json(current);
        var result = await service.Execute(row.Id, actor, new BillingAdminRequest(Guid.NewGuid(), "cancel-renewal", token, "Synthetic provider mismatch"), CancellationToken.None);
        Assert.AreEqual("unknown", result.Status);
        f.Database.ChangeTracker.Clear();
        Assert.IsNotNull(JsonData.Object((await f.Database.Workspaces.SingleAsync(x => x.Id == row.Id)).Settings)["billing_admin_pending"]);
    }
    [TestMethod]
    public async Task Stale_version_and_foreign_actor_are_rejected_before_provider_write()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var current = BillingTestData.CurrentSubscription(f.Organization);
        var row = await Seed(f, current);
        using var handler = new BillingHttpHandler();
        var service = Service(f, handler);
        string actor = Guid.NewGuid().ToString();
        handler.Json(current);
        string token = Token(await service.Preview(row.Id, actor, "cancel-renewal", null, null, null, CancellationToken.None));
        var request = new BillingAdminRequest(Guid.NewGuid(), "cancel-renewal", token, "Synthetic cancellation reason");
        var foreign = await Assert.ThrowsExactlyAsync<DineFault>(() => service.Execute(row.Id, Guid.NewGuid().ToString(), request, CancellationToken.None));
        Assert.AreEqual(409, foreign.Status);
        row.Version = Guid.NewGuid();
        await f.Database.SaveChangesAsync();
        var stale = await Assert.ThrowsExactlyAsync<DineFault>(() => service.Execute(row.Id, actor, request, CancellationToken.None));
        Assert.AreEqual(412, stale.Status);
        Assert.AreEqual(1, handler.Requests.Count);
        Assert.AreEqual(0, await f.Database.BillingCommands.CountAsync(x => x.OrganizationId == f.Organization));
    }
    [TestMethod]
    public async Task Lost_refund_response_stays_unknown_blocks_duplicates_and_reconciles_only_matching_provider_metadata()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var row = await Seed(f, BillingTestData.CurrentSubscription(f.Organization));
        using var handler = new BillingHttpHandler();
        var service = Service(f, handler);
        string actor = Guid.NewGuid().ToString();
        var order = BillingTestData.OrderData();
        order["net_amount"] = 1000;
        order["customer"] = new JsonObject { ["external_id"] = f.Organization.ToString() };
        handler.Json(order);
        string token = Token(await service.Preview(row.Id, actor, "refund", null, BillingTestData.Order, 500, CancellationToken.None));
        handler.Json(order);
        handler.Replies.Enqueue(_ => throw new HttpRequestException("synthetic lost response"));
        var request = new BillingAdminRequest(Guid.NewGuid(), "refund", token, "Synthetic service disruption");
        var result = await service.Execute(row.Id, actor, request, CancellationToken.None);
        Assert.AreEqual("unknown", result.Status);
        _ = await service.Execute(row.Id, actor, request, CancellationToken.None);
        Assert.AreEqual(3, handler.Requests.Count);
        var blocked = await Assert.ThrowsExactlyAsync<DineFault>(() => service.Preview(row.Id, actor, "refund", null, BillingTestData.Order, 500, CancellationToken.None));
        Assert.AreEqual(409, blocked.Status);
        await Assert.ThrowsExactlyAsync<DineFault>(() => BillingTestData.Service(f.Database, handler).CancelAsync(f.Organization, false, CancellationToken.None));
        Assert.AreEqual(3, handler.Requests.Count);
        result.CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-3);
        await f.Database.SaveChangesAsync();
        handler.Json(order);
        handler.Json(new()
        {
            ["items"] = new JsonArray()
        });
        result = await service.Reconcile(row.Id, request.CommandId, actor, "First reconciliation check", CancellationToken.None);
        Assert.AreEqual("unknown", result.Status);
        handler.Json(order);
        handler.Json(new()
        {
            ["items"] = new JsonArray(new JsonObject { ["id"] = Guid.NewGuid().ToString(), ["order_id"] = BillingTestData.Order, ["customer_id"] = BillingTestData.Customer, ["amount"] = 500, ["currency"] = "try", ["status"] = "succeeded", ["metadata"] = new JsonObject { ["dine_admin_command_id"] = request.CommandId.ToString() } })
        });
        result = await service.Reconcile(row.Id, request.CommandId, actor, "Verified provider refund", CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        f.Database.ChangeTracker.Clear();
        Assert.IsNull(JsonData.Object((await f.Database.Workspaces.SingleAsync(x => x.Id == row.Id)).Settings)["billing_admin_pending"]);
    }
    [TestMethod]
    public async Task Refund_over_remaining_net_amount_and_foreign_orders_are_rejected_without_posting()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var row = await Seed(f, BillingTestData.CurrentSubscription(f.Organization));
        using var handler = new BillingHttpHandler();
        var service = Service(f, handler);
        string actor = Guid.NewGuid().ToString();
        var order = BillingTestData.OrderData();
        order["net_amount"] = 1000;
        order["customer"] = new JsonObject { ["external_id"] = f.Organization.ToString() };
        handler.Json(order);
        var invalid = await Assert.ThrowsExactlyAsync<DineFault>(() => service.Preview(row.Id, actor, "refund", null, BillingTestData.Order, 801, CancellationToken.None));
        Assert.AreEqual(409, invalid.Status);
        order["customer"]!["external_id"] = Guid.NewGuid().ToString();
        handler.Json(order);
        var foreign = await Assert.ThrowsExactlyAsync<DineFault>(() => service.Preview(row.Id, actor, "refund", null, BillingTestData.Order, 500, CancellationToken.None));
        Assert.AreEqual(404, foreign.Status);
        Assert.IsTrue(handler.Requests.All(x => x.Method == "GET"));
    }
    [TestMethod]
    public async Task Period_change_uses_next_period_and_a_changed_catalog_rejects_before_patch()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var current = BillingTestData.CurrentSubscription(f.Organization);
        var row = await Seed(f, current);
        using var handler = new BillingHttpHandler();
        var service = Service(f, handler);
        string actor = Guid.NewGuid().ToString();
        handler.Json(current);
        handler.Json(BillingTestData.Product("annual", 10000));
        string token = Token(await service.Preview(row.Id, actor, "change-plan", "annual", null, null, CancellationToken.None));
        handler.Json(current);
        handler.Json(BillingTestData.Product("annual", 20000));
        var result = await service.Execute(row.Id, actor, new(Guid.NewGuid(), "change-plan", token, "Yearly plan requested"), CancellationToken.None);
        Assert.AreEqual("rejected", result.Status);
        Assert.IsTrue(handler.Requests.All(x => x.Method == "GET"));
    }
}
