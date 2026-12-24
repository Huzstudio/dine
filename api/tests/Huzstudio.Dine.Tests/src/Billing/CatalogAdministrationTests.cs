using System.Net;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
[DoNotParallelize]
public sealed class CatalogAdministrationTests
{
    [TestMethod]
    public async Task Discount_creation_is_scoped_reserved_and_exact_replay_never_posts_twice()
    {
        await using var f = new CatalogTestFixture();
        f.Products();
        var request = await f.Preview();
        f.Products();
        f.Handler.Replies.Enqueue(r => BillingHttpHandler.Reply(CatalogTestFixture.Created(r)));
        var result = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        var sent = JsonNode.Parse(f.Handler.Requests.Last().Body)!;
        Assert.AreEqual(2, sent["products"]!.AsArray().Count);
        Assert.AreEqual(2500, sent["basis_points"]!.GetValue<int>());
        Assert.AreEqual(1, sent["max_redemptions_per_customer"]!.GetValue<int>());
        Assert.AreEqual(1, await f.Database.Database.CatalogCommands.CountAsync(x => x.Id == request.CommandId));
        _ = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual(1, f.Handler.Requests.Count(x => x.Method == "POST"));
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.Service.Execute(f.Actor, request with { Reason = "Different intent" }, CancellationToken.None));
    }
    [TestMethod]
    public async Task Stale_catalog_and_foreign_actor_reject_before_write()
    {
        await using var f = new CatalogTestFixture();
        f.Products();
        var request = await f.Preview();
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.Service.Execute(Guid.NewGuid().ToString(), request, CancellationToken.None));
        f.Handler.Json(BillingTestData.Product("monthly", 40000));
        f.Handler.Json(BillingTestData.Product("annual"));
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => f.Service.Execute(f.Actor, request, CancellationToken.None));
        Assert.AreEqual(412, fault.Status);
        Assert.IsTrue(f.Handler.Requests.All(x => x.Method == "GET"));
    }
    [TestMethod]
    public async Task Lost_response_blocks_new_commands_and_reconciles_by_exact_metadata_without_posting()
    {
        await using var f = new CatalogTestFixture();
        f.Products();
        var request = await f.Preview();
        f.Products();
        JsonObject? created = null;
        f.Handler.Replies.Enqueue(r => { created = CatalogTestFixture.Created(r); throw new HttpRequestException("synthetic timeout"); });
        var result = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual("unknown", result.Status);
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.Service.Execute(f.Actor, request with { CommandId = Guid.NewGuid() }, CancellationToken.None));
        result.CreatedAt = DateTimeOffset.UtcNow.AddMinutes(-3);
        await f.Database.Database.SaveChangesAsync();
        f.Handler.Json(new()
        {
            ["items"] = new JsonArray(),
            ["pagination"] = new JsonObject { ["max_page"] = 1 }
        });
        result = await f.Service.Reconcile(result.Id, f.Actor, "Check missing provider result", CancellationToken.None);
        Assert.AreEqual("unknown", result.Status);
        f.Handler.Json(new()
        {
            ["items"] = new JsonArray(created),
            ["pagination"] = new JsonObject { ["max_page"] = 1 }
        });
        result = await f.Service.Reconcile(result.Id, f.Actor, "Check matched provider result", CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        Assert.AreEqual(1, f.Handler.Requests.Count(x => x.Method == "POST"));
    }
    [TestMethod]
    public async Task Fixed_discount_uses_catalog_currency_and_preserves_dates_and_limits()
    {
        await using var f = new CatalogTestFixture();
        f.Products();
        var draft = CatalogTestFixture.Draft with
        {
            Type = "fixed",
            AmountMinor = 1500,
            BasisPoints = null,
            StartsAt = DateTimeOffset.UtcNow.AddDays(1),
            EndsAt = DateTimeOffset.UtcNow.AddDays(7),
            Duration = "repeating",
            DurationInMonths = 24,
            Periods = ["annual"]
        };
        var request = await f.Preview(draft);
        f.Products();
        f.Handler.Replies.Enqueue(r => BillingHttpHandler.Reply(CatalogTestFixture.Created(r)));
        var result = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        var body = JsonNode.Parse(f.Handler.Requests.Last().Body)!;
        Assert.AreEqual(1500, body["amounts"]!["try"]!.GetValue<int>());
        Assert.AreEqual(24, body["duration_in_months"]!.GetValue<int>());
    }
    [TestMethod]
    public async Task Global_or_mixed_product_discount_cannot_be_modified_or_deleted()
    {
        await using var f = new CatalogTestFixture();
        string id = Guid.NewGuid().ToString();
        foreach (var products in new[] { new JsonArray(), new JsonArray(BillingTestData.Monthly, Guid.NewGuid().ToString()) })
        {
            f.Handler.Json(new()
            {
                ["id"] = id,
                ["products"] = products
            });
            var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => f.Preview(new("discount-delete", TargetId: id)));
            Assert.AreEqual(404, fault.Status);
        }
        Assert.IsTrue(f.Handler.Requests.All(x => x.Method == "GET"));
    }
    [TestMethod]
    public async Task Product_price_replaces_sale_price_and_never_patches_subscriptions()
    {
        await using var f = new CatalogTestFixture();
        f.Handler.Json(BillingTestData.Product("monthly"));
        var request = await f.Preview(new("product-update", Period: "monthly", Name: "Pro monthly", Description: "Updated", AmountMinor: 150000));
        f.Handler.Json(BillingTestData.Product("monthly"));
        f.Handler.Replies.Enqueue(r => { var sent = JsonNode.Parse(r.Body)!; var response = BillingTestData.Product("monthly", 150000); response["name"] = "Pro monthly"; response["description"] = "Updated"; response["metadata"] = sent["metadata"]!.DeepClone(); return BillingHttpHandler.Reply(response); });
        var result = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        Assert.AreEqual("PATCH", f.Handler.Requests.Last().Method);
        Assert.IsTrue(f.Handler.Requests.Last().Uri.AbsolutePath.StartsWith("/v1/products/", StringComparison.Ordinal));
        Assert.AreEqual(1, JsonNode.Parse(f.Handler.Requests.Last().Body)!["prices"]!.AsArray().Count);
    }
    [TestMethod]
    public async Task Invalid_percentage_scope_dates_and_duration_never_create_provider_state()
    {
        await using var f = new CatalogTestFixture();
        foreach (var invalid in new[] { CatalogTestFixture.Draft with { BasisPoints = 10001 }, CatalogTestFixture.Draft with { Periods = [] }, CatalogTestFixture.Draft with { Duration = "repeating", DurationInMonths = null }, CatalogTestFixture.Draft with { EndsAt = DateTimeOffset.UtcNow.AddDays(-1) } })
        {
            f.Products();
            await Assert.ThrowsExactlyAsync<DineFault>(() => f.Preview(invalid));
        }
        Assert.IsTrue(f.Handler.Requests.All(x => x.Method == "GET"));
    }
    [TestMethod]
    public async Task Known_provider_validation_rejection_is_recorded_without_blocking_future_commands()
    {
        await using var f = new CatalogTestFixture();
        f.Products();
        var request = await f.Preview();
        f.Products();
        f.Handler.Json(new()
        {
            ["detail"] = "synthetic invalid duplicate code"
        }, HttpStatusCode.UnprocessableEntity);
        var result = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual("rejected", result.Status);
        _ = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual(1, f.Handler.Requests.Count(x => x.Method == "POST"));
    }
    [TestMethod]
    public async Task Discount_update_preserves_metadata_and_delete_uses_only_the_verified_target()
    {
        await using var f = new CatalogTestFixture();
        string id = Guid.NewGuid().ToString();
        var current = new JsonObject { ["id"] = id, ["name"] = "Before", ["products"] = new JsonArray(BillingTestData.Monthly), ["redemptions_count"] = 0, ["metadata"] = new JsonObject { ["campaign"] = "preserved" } };
        var draft = CatalogTestFixture.Draft with
        {
            Action = "discount-update",
            TargetId = id,
            Periods = ["monthly"]
        };
        f.Handler.Json(current);
        var request = await f.Preview(draft);
        f.Handler.Json(current);
        f.Handler.Replies.Enqueue(r => { var updated = JsonNode.Parse(r.Body)!.AsObject(); updated["id"] = id; return BillingHttpHandler.Reply(updated); });
        var result = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        Assert.AreEqual("preserved", JsonNode.Parse(f.Handler.Requests.Last().Body)!["metadata"]!["campaign"]!.GetValue<string>());
        f.Handler.Json(current);
        var delete = await f.Preview(new("discount-delete", TargetId: id));
        f.Handler.Json(current);
        f.Handler.Replies.Enqueue(_ => new(HttpStatusCode.NoContent));
        result = await f.Service.Execute(f.Actor, delete, CancellationToken.None);
        Assert.AreEqual("completed", result.Status);
        Assert.AreEqual("DELETE", f.Handler.Requests.Last().Method);
        Assert.AreEqual("/v1/discounts/" + id, f.Handler.Requests.Last().Uri.AbsolutePath);
    }
    [TestMethod]
    public async Task Successful_response_with_wrong_command_metadata_stays_unknown()
    {
        await using var f = new CatalogTestFixture();
        f.Products();
        var request = await f.Preview();
        f.Products();
        f.Handler.Replies.Enqueue(r => { var value = CatalogTestFixture.Created(r); value["metadata"]!["dine_catalog_command_id"] = Guid.NewGuid().ToString(); return BillingHttpHandler.Reply(value); });
        var result = await f.Service.Execute(f.Actor, request, CancellationToken.None);
        Assert.AreEqual("unknown", result.Status);
    }

}
