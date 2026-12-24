using System.Text.Json.Nodes;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class BillingProjectionTests
{
    [TestMethod]
    public void Active_recurring_price_contract_rejects_wrong_period_trials_variable_and_ambiguous_prices()
    {
        var product = BillingTestData.Product("annual");
        var price = BillingProjection.Price(product, "annual");
        Assert.AreEqual(129900, JsonData.Int(price, "amount"));
        Assert.AreEqual("TRY", JsonData.Text(price, "currency"));
        Assert.ThrowsExactly<DineFault>(() => BillingProjection.Price(product, "monthly"));
        product["trial_interval"] = "day";
        Assert.ThrowsExactly<DineFault>(() => BillingProjection.Price(product, "annual"));
        product["trial_interval"] = null;
        JsonData.Array(product["prices"]).Add(JsonData.Array(product["prices"])[0]!.DeepClone());
        Assert.ThrowsExactly<DineFault>(() => BillingProjection.Price(product, "annual"));
    }
    [TestMethod]
    public void Customer_external_identity_and_provider_customer_id_both_bind_ownership()
    {
        Guid organization = Guid.NewGuid();
        var subscription = BillingTestData.CurrentSubscription(organization);
        BillingProjection.Owns(subscription, organization, BillingTestData.Customer);
        Assert.ThrowsExactly<DineFault>(() => BillingProjection.Owns(subscription, Guid.NewGuid(), BillingTestData.Customer));
        Assert.ThrowsExactly<DineFault>(() => BillingProjection.Owns(subscription, organization, Guid.NewGuid().ToString()));
    }
    [TestMethod]
    public void Canceled_canonical_subscription_never_retains_paid_limits_even_with_a_future_period_end()
    {
        var subscription = BillingTestData.CurrentSubscription(Guid.NewGuid());
        Assert.IsTrue(WorkspaceData.Paid(new()
        {
            ["dine_subscription"] = BillingProjection.Snapshot(subscription, BillingTestData.Options)
        }));
        subscription["status"] = "canceled";
        var snapshot = BillingProjection.Snapshot(subscription, BillingTestData.Options);
        Assert.AreEqual("inactive", JsonData.Text(snapshot, "status"));
        Assert.IsFalse(WorkspaceData.Paid(new()
        {
            ["dine_subscription"] = snapshot
        }));
    }
    [TestMethod]
    public void Nullable_provider_modification_and_billing_fields_use_safe_fallbacks_without_relaxing_form_validation()
    {
        Guid organization = Guid.NewGuid();
        var subscription = BillingTestData.CurrentSubscription(organization);
        subscription["modified_at"] = null;
        var snapshot = BillingProjection.Snapshot(subscription, BillingTestData.Options);
        Assert.AreEqual(JsonData.Text(subscription, "created_at"), JsonData.Text(snapshot, "polar_event_at"));
        var customer = new JsonObject
        {
            ["id"] = BillingTestData.Customer,
            ["name"] = "Synthetic fallback",
            ["billing_name"] = null,
            ["default_payment_method_id"] = null,
            ["billing_address"] = new JsonObject { ["country"] = "TR", ["line1"] = "Synthetic street", ["line2"] = null, ["postal_code"] = null, ["city"] = null, ["state"] = null }
        };
        var methods = new JsonObject { ["items"] = new JsonArray(new JsonObject { ["id"] = "fixture-card", ["type"] = "card", ["method_metadata"] = new JsonObject { ["brand"] = "visa", ["last4"] = "4242", ["exp_month"] = 12, ["exp_year"] = 2030 } }), ["pagination"] = new JsonObject { ["total_count"] = 1 } };
        var orders = new JsonObject { ["items"] = new JsonArray(), ["pagination"] = new JsonObject { ["total_count"] = 0, ["max_page"] = 1 } };
        var overview = BillingProjection.Overview(subscription, customer, methods, orders, BillingTestData.Session(organization), BillingTestData.Options, 1);
        Assert.AreEqual("Synthetic fallback", JsonData.Text(JsonData.Obj(overview["customer"]), "name"));
        Assert.AreEqual("4242", JsonData.Text(JsonData.Obj(overview["card"]), "last4"));
        Assert.ThrowsExactly<DineFault>(() => JsonData.Text(new() { ["name"] = null }, "name"));
    }
    [TestMethod]
    public void Order_refunds_include_refunded_tax_and_foreign_customer_orders_are_rejected()
    {
        Guid organization = Guid.NewGuid();
        var subscription = BillingTestData.CurrentSubscription(organization);
        var customer = new JsonObject { ["id"] = BillingTestData.Customer, ["name"] = "Synthetic", ["billing_address"] = new JsonObject { ["country"] = "TR" } };
        var methods = new JsonObject { ["items"] = new JsonArray(), ["pagination"] = new JsonObject { ["total_count"] = 0 } };
        var orders = new JsonObject { ["items"] = new JsonArray(BillingTestData.OrderData()), ["pagination"] = new JsonObject { ["total_count"] = 1, ["max_page"] = 1 } };
        var result = BillingProjection.Overview(subscription, customer, methods, orders, BillingTestData.Session(organization), BillingTestData.Options, 1);
        Assert.AreEqual(220, JsonData.Int(JsonData.Obj(result["orders"]![0]), "refunded"));
        orders["items"]![0]!["customer_id"] = Guid.NewGuid().ToString();
        Assert.ThrowsExactly<DineFault>(() => BillingProjection.Overview(subscription, customer, methods, orders, BillingTestData.Session(organization), BillingTestData.Options, 1));
    }
}
