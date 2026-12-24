using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class BillingServicePostgresTests
{
    [TestMethod]
    public async Task Foreign_subscription_and_invoice_customer_cannot_create_an_invoice_or_return_provider_data()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var subscription = BillingTestData.CurrentSubscription(f.Organization);
        await Seed(f, subscription);
        using var handler = new BillingHttpHandler();
        var foreign = subscription.DeepClone().AsObject();
        foreign["customer"]!["external_id"] = Guid.NewGuid().ToString();
        handler.Json(foreign);
        var service = BillingTestData.Service(f.Database, handler);
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => service.PrepareInvoiceAsync(f.Organization, BillingTestData.Order, true, CancellationToken.None));
        Assert.AreEqual(404, fault.Status);
        Assert.AreEqual(1, handler.Requests.Count);
        handler.Json(subscription);
        handler.Json(BillingTestData.Session(f.Organization));
        var order = BillingTestData.OrderData();
        order["customer_id"] = Guid.NewGuid().ToString();
        handler.Json(order);
        fault = await Assert.ThrowsExactlyAsync<DineFault>(() => service.PrepareInvoiceAsync(f.Organization, BillingTestData.Order, true, CancellationToken.None));
        Assert.AreEqual(404, fault.Status);
        handler.Json(subscription);
        handler.Json(BillingTestData.Session(f.Organization));
        var wrongOrder = BillingTestData.OrderData();
        wrongOrder["id"] = Guid.NewGuid().ToString();
        handler.Json(wrongOrder);
        fault = await Assert.ThrowsExactlyAsync<DineFault>(() => service.PrepareInvoiceAsync(f.Organization, BillingTestData.Order, true, CancellationToken.None));
        Assert.AreEqual(404, fault.Status);
        Assert.IsFalse(handler.Requests.Any(row => row.Method == "POST" && row.Uri.AbsolutePath.EndsWith("/invoice", StringComparison.Ordinal)));
        Assert.IsTrue(handler.Requests.Where(row => row.Uri.AbsolutePath.StartsWith("/v1/customer-portal/", StringComparison.Ordinal)).All(row => row.Authorization == "Bearer Synthetic-customer-session-credential"));
    }

    [TestMethod]
    public async Task Invoice_download_uses_an_allowlisted_origin_without_forwarding_provider_credentials_and_validates_pdf()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var subscription = BillingTestData.CurrentSubscription(f.Organization);
        await Seed(f, subscription);
        using var handler = new BillingHttpHandler();
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Polar:InvoiceAllowedHosts:0"] = "billing-assets.example.invalid" }).Build();
        var service = BillingTestData.Service(f.Database, handler, configuration: config);
        handler.Json(subscription);
        handler.Json(BillingTestData.Session(f.Organization));
        handler.Json(BillingTestData.OrderData());
        handler.Json(new()
        {
            ["url"] = "https://untrusted.example/invoice.pdf"
        });
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => service.InvoiceAsync(f.Organization, BillingTestData.Order, CancellationToken.None));
        Assert.AreEqual(503, fault.Status);
        Assert.AreEqual(4, handler.Requests.Count);
        handler.Json(subscription);
        handler.Json(BillingTestData.Session(f.Organization));
        handler.Json(BillingTestData.OrderData());
        handler.Json(new()
        {
            ["url"] = "https://billing-assets.example.invalid/invoice.pdf"
        });
        handler.Replies.Enqueue(_ => new(HttpStatusCode.OK) { Content = new ByteArrayContent(Encoding.ASCII.GetBytes("%PDF-synthetic-owned-fixture")) });
        var pdf = await service.InvoiceAsync(f.Organization, BillingTestData.Order, CancellationToken.None);
        Assert.IsTrue(pdf.AsSpan().StartsWith("%PDF-"u8));
        Assert.AreEqual("billing-assets.example.invalid", handler.Requests[^1].Uri.Host);
        Assert.IsNull(handler.Requests[^1].Authorization);
    }

    [TestMethod]
    public async Task Annual_quote_binds_organization_current_price_and_subscription_source_stamp_before_mutation()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var subscription = BillingTestData.CurrentSubscription(f.Organization);
        await Seed(f, subscription);
        using var handler = new BillingHttpHandler();
        var protection = new EphemeralDataProtectionProvider();
        var service = BillingTestData.Service(f.Database, handler, protection);
        handler.Json(subscription);
        handler.Json(BillingTestData.Product("annual"));
        string token = JsonData.Text(await service.PreviewUpgradeAsync(f.Organization, CancellationToken.None), "token");
        var foreign = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(Guid.NewGuid(), token, CancellationToken.None));
        Assert.AreEqual(409, foreign.Status);
        Assert.AreEqual(2, handler.Requests.Count);
        handler.Json(subscription);
        handler.Json(BillingTestData.Product("annual", 139900));
        var changed = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual("dine.upgrade_quote_changed", changed.Code);
        var newer = subscription.DeepClone().AsObject();
        newer["modified_at"] = "2026-10-25T17:00:00Z";
        handler.Json(newer);
        handler.Json(BillingTestData.Product("annual"));
        changed = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual("dine.upgrade_quote_changed", changed.Code);
        var otherCurrency = BillingTestData.Product("annual");
        otherCurrency["prices"]![0]!["price_currency"] = "eur";
        handler.Json(subscription);
        handler.Json(otherCurrency);
        changed = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual("dine.upgrade_quote_changed", changed.Code);
        var otherPeriod = subscription.DeepClone().AsObject();
        otherPeriod["current_period_end"] = DateTimeOffset.UtcNow.AddMonths(2).ToString("O");
        handler.Json(otherPeriod);
        handler.Json(BillingTestData.Product("annual"));
        changed = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual("dine.upgrade_quote_changed", changed.Code);
        Assert.IsFalse(handler.Requests.Any(row => row.Method == "PATCH"));
    }

    [TestMethod]
    public async Task Expired_annual_quote_fails_without_reading_or_mutating_provider_state()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        using var handler = new BillingHttpHandler();
        var protection = new EphemeralDataProtectionProvider();
        var quote = new BillingQuote(BillingTestData.Subscription, "2026-10-24T17:00:00Z", "2026-11-24T17:00:00Z", "129900", "TRY");
        string token = protection.CreateProtector("Huzstudio.Dine.Polar.Upgrade.v1", f.Organization.ToString()).ToTimeLimitedDataProtector().Protect(JsonSerializer.Serialize(quote), DateTimeOffset.UtcNow.AddMinutes(-1));
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => BillingTestData.Service(f.Database, handler, protection).ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual(409, fault.Status);
        Assert.AreEqual(0, handler.Requests.Count);
    }

    [TestMethod]
    public async Task Annual_confirmation_is_consumed_even_if_provider_response_remains_stale_and_preserves_concurrent_business_changes()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var subscription = BillingTestData.CurrentSubscription(f.Organization);
        await Seed(f, subscription);
        using var handler = new BillingHttpHandler();
        var service = BillingTestData.Service(f.Database, handler);
        handler.Json(subscription);
        handler.Json(BillingTestData.Product("annual"));
        string token = JsonData.Text(await service.PreviewUpgradeAsync(f.Organization, CancellationToken.None), "token");
        handler.Json(subscription);
        handler.Json(BillingTestData.Product("annual"));
        handler.Replies.Enqueue(_ =>
        {
            using var concurrent = new DineDbContext(f.Options);
            var row = concurrent.Workspaces.Single(workspace => workspace.OrganizationId == f.Organization);
            var settings = JsonData.Object(row.Settings);
            settings["business_information"] = new JsonObject { ["company_name"] = "Concurrent preserved name" };
            row.Settings = settings.ToJsonString();
            row.Version = Guid.NewGuid();
            concurrent.SaveChanges();
            return BillingHttpHandler.Reply(subscription);
        });
        await service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None);
        f.Database.ChangeTracker.Clear();
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual(409, fault.Status);
        Assert.AreEqual(1, handler.Requests.Count(row => row.Method == "PATCH"));
        var saved = JsonData.Object((await f.Database.Workspaces.SingleAsync(row => row.OrganizationId == f.Organization)).Settings);
        Assert.AreEqual("Concurrent preserved name", JsonData.Text(JsonData.Obj(saved["business_information"]), "company_name"));
    }

    [TestMethod]
    public async Task Unknown_annual_patch_outcome_blocks_replay_and_cancel_until_new_canonical_state_resolves_it()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var subscription = BillingTestData.CurrentSubscription(f.Organization);
        await Seed(f, subscription);
        using var handler = new BillingHttpHandler();
        var service = BillingTestData.Service(f.Database, handler);
        handler.Json(subscription);
        handler.Json(BillingTestData.Product("annual"));
        string token = JsonData.Text(await service.PreviewUpgradeAsync(f.Organization, CancellationToken.None), "token");
        handler.Json(subscription);
        handler.Json(BillingTestData.Product("annual"));
        handler.Replies.Enqueue(_ => throw new HttpRequestException("Synthetic lost provider response"));
        var unavailable = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual(503, unavailable.Status);
        f.Database.ChangeTracker.Clear();
        var repeated = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual(409, repeated.Status);
        var cancel = await Assert.ThrowsExactlyAsync<DineFault>(() => service.CancelAsync(f.Organization, false, CancellationToken.None));
        Assert.AreEqual(409, cancel.Status);
        Assert.AreEqual(1, handler.Requests.Count(row => row.Method == "PATCH"));
        var canonical = subscription.DeepClone().AsObject();
        canonical["modified_at"] = "2026-10-25T17:00:00Z";
        canonical["pending_update"] = new JsonObject { ["product_id"] = BillingTestData.Annual, ["applies_at"] = JsonData.Text(subscription, "current_period_end") };
        handler.Json(canonical);
        Assert.IsTrue(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        f.Database.ChangeTracker.Clear();
        var saved = JsonData.Object((await f.Database.Workspaces.SingleAsync(row => row.OrganizationId == f.Organization)).Settings);
        Assert.AreNotEqual("reserved", JsonData.Text(JsonData.Obj(saved["billing_upgrade_attempt"]), "status"));
        repeated = await Assert.ThrowsExactlyAsync<DineFault>(() => service.ConfirmUpgradeAsync(f.Organization, token, CancellationToken.None));
        Assert.AreEqual(409, repeated.Status);
        Assert.AreEqual(1, handler.Requests.Count(row => row.Method == "PATCH"));
    }

    [TestMethod]
    public async Task Subscription_sync_requires_checkout_correlation_is_idempotent_and_rejects_stale_downgrades()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var subscription = BillingTestData.CurrentSubscription(f.Organization);
        using var handler = new BillingHttpHandler();
        var service = BillingTestData.Service(f.Database, handler);
        handler.Json(subscription);
        handler.Json(new()
        {
            ["external_customer_id"] = f.Organization.ToString(),
            ["customer_id"] = BillingTestData.Customer,
            ["status"] = "succeeded"
        });
        Assert.IsFalse(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        await Seed(f, null, new()
        {
            ["billing_checkout_id"] = BillingTestData.Checkout
        });
        handler.Json(subscription);
        handler.Json(new()
        {
            ["external_customer_id"] = f.Organization.ToString(),
            ["customer_id"] = BillingTestData.Customer,
            ["status"] = "succeeded"
        });
        Assert.IsTrue(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        f.Database.ChangeTracker.Clear();
        int events = await f.Database.Events.CountAsync(row => row.OrganizationId == f.Organization && row.Code == "subscription_synced");
        handler.Json(subscription);
        Assert.IsTrue(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        Assert.AreEqual(events, await f.Database.Events.CountAsync(row => row.OrganizationId == f.Organization && row.Code == "subscription_synced"));
        var stale = subscription.DeepClone().AsObject();
        stale["modified_at"] = "2026-10-24T16:00:00Z";
        stale["status"] = "canceled";
        handler.Json(stale);
        Assert.IsFalse(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        f.Database.ChangeTracker.Clear();
        Assert.IsTrue(WorkspaceData.Paid(JsonData.Object((await f.Database.Workspaces.SingleAsync(row => row.OrganizationId == f.Organization)).Settings)));
        var canceled = subscription.DeepClone().AsObject();
        canceled["modified_at"] = "2026-10-25T17:00:00Z";
        canceled["status"] = "canceled";
        handler.Json(canceled);
        Assert.IsTrue(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        f.Database.ChangeTracker.Clear();
        Assert.IsFalse(WorkspaceData.Paid(JsonData.Object((await f.Database.Workspaces.SingleAsync(row => row.OrganizationId == f.Organization)).Settings)));
    }

    [TestMethod]
    public async Task Unknown_checkout_post_outcome_reserves_intent_and_prevents_a_second_provider_post()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        using var handler = new BillingHttpHandler();
        var service = BillingTestData.Service(f.Database, handler);
        handler.Json(BillingTestData.Product("monthly"));
        handler.Json(BillingTestData.Product("annual"));
        handler.Replies.Enqueue(_ => throw new HttpRequestException("Synthetic unknown checkout outcome"));
        var lost = await Assert.ThrowsExactlyAsync<DineFault>(() => service.CheckoutAsync(f.Organization, "monthly", CancellationToken.None));
        Assert.AreEqual(503, lost.Status);
        f.Database.ChangeTracker.Clear();
        var saved = JsonData.Object((await f.Database.Workspaces.SingleAsync(row => row.OrganizationId == f.Organization)).Settings);
        Assert.IsTrue(JsonData.Text(saved, "billing_checkout_attempt").Length > 0);
        Assert.IsNull(saved["billing_checkout_id"]);
        handler.Json(BillingTestData.Product("monthly"));
        handler.Json(BillingTestData.Product("annual"));
        var pending = await Assert.ThrowsExactlyAsync<DineFault>(() => service.CheckoutAsync(f.Organization, "annual", CancellationToken.None));
        Assert.AreEqual(409, pending.Status);
        Assert.AreEqual(1, handler.Requests.Count(row => row.Method == "POST" && row.Uri.AbsolutePath == "/v1/checkouts/"));
        Assert.IsTrue(JsonNode.Parse(handler.Requests.Single(row => row.Method == "POST" && row.Uri.AbsolutePath == "/v1/checkouts/").Body)!["allow_discount_codes"]!.GetValue<bool>());
    }

    [TestMethod]
    public async Task Unknown_checkout_recovery_requires_matching_reservation_metadata_and_persists_the_canonical_checkout()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var subscription = BillingTestData.CurrentSubscription(f.Organization);
        await Seed(f, null, new()
        {
            ["billing_checkout_attempt"] = "Synthetic-reserved-attempt"
        });
        using var handler = new BillingHttpHandler();
        var service = BillingTestData.Service(f.Database, handler);
        var checkout = new JsonObject
        {
            ["id"] = BillingTestData.Checkout,
            ["external_customer_id"] = f.Organization.ToString(),
            ["customer_id"] = BillingTestData.Customer,
            ["status"] = "succeeded",
            ["metadata"] = new JsonObject { ["dine_organization_id"] = f.Organization.ToString(), ["dine_checkout_attempt"] = "Wrong-attempt" }
        };
        handler.Json(subscription);
        handler.Json(checkout);
        Assert.IsFalse(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        checkout["metadata"]!["dine_checkout_attempt"] = "Synthetic-reserved-attempt";
        handler.Json(subscription);
        handler.Json(checkout);
        Assert.IsTrue(await service.SyncAsync(BillingTestData.Subscription, CancellationToken.None));
        f.Database.ChangeTracker.Clear();
        var saved = JsonData.Object((await f.Database.Workspaces.SingleAsync(row => row.OrganizationId == f.Organization)).Settings);
        Assert.AreEqual(BillingTestData.Checkout, JsonData.Text(saved, "billing_checkout_id"));
        Assert.IsTrue(WorkspaceData.Paid(saved));
    }

    private static async Task Seed(DineDatabaseFixture fixture, JsonObject? subscription, JsonObject? additions = null)
    {
        var row = await fixture.Database.Workspaces.SingleAsync(workspace => workspace.OrganizationId == fixture.Organization);
        var settings = WorkspaceData.Defaults();
        if (subscription is not null)
        {
            settings["dine_subscription"] = BillingProjection.Snapshot(subscription, BillingTestData.Options);
        }
        if (additions is not null)
        {
            foreach (var field in additions)
            {
                settings[field.Key] = field.Value?.DeepClone();
            }
        }
        row.Settings = settings.ToJsonString();
        row.Version = Guid.NewGuid();
        await fixture.Database.SaveChangesAsync();
        fixture.Database.ChangeTracker.Clear();
    }
}
