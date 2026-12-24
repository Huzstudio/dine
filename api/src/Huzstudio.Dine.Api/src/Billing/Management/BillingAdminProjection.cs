using System.Text.Json.Nodes;
using System.Security.Cryptography;
using System.Text;

namespace Huzstudio.Dine;

public static class BillingAdminProjection
{
    public static string Hash(JsonObject value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value.ToJsonString())));
    public static JsonObject Subscription(WorkspaceRow row)
    {
        var settings = JsonData.Object(row.Settings);
        var sub = settings["dine_subscription"] as JsonObject ?? new();
        var business = settings["business_information"] as JsonObject ?? new();
        return new JsonObject
        {
            ["id"] = row.Id.ToString(),
            ["organizationId"] = row.OrganizationId.ToString(),
            ["name"] = PolarData.Text(business, "company_name", "İsimsiz işletme"),
            ["tier"] = WorkspaceData.Paid(settings) ? "pro" : "free",
            ["period"] = PolarData.Text(sub, "plan", "free"),
            ["status"] = PolarData.Text(sub, "status", "active"),
            ["providerStatus"] = PolarData.Text(sub, "polar_status", "none"),
            ["startedAt"] = JsonData.Clone(sub["polar_subscription_created_at"]),
            ["periodEnd"] = JsonData.Clone(sub["expires_at"]),
            ["nextBilledAt"] = JsonData.Clone(sub["next_billed_at"]),
            ["cancelAtPeriodEnd"] = sub["scheduled_change"] is JsonObject change && PolarData.Text(change, "action") == "cancel",
            ["pendingPlan"] = JsonData.Clone(sub["pending_plan"]),
            ["pendingPlanAt"] = JsonData.Clone(sub["pending_plan_at"]),
            ["syncedAt"] = JsonData.Clone(sub["polar_event_at"]),
            ["hasProviderCustomer"] = PolarData.Text(sub, "polar_customer_id").Length > 0,
            ["subscriptionId"] = JsonData.Clone(sub["polar_subscription_id"]),
            ["customerId"] = JsonData.Clone(sub["polar_customer_id"]),
            ["pendingCommand"] = JsonData.Clone(settings["billing_admin_pending"]),
            ["checkoutPending"] = PolarData.Text(settings, "billing_checkout_attempt").Length > 0,
            ["version"] = row.Version.ToString(),
            ["createdAt"] = row.CreatedAt.ToString("O")
        };
    }
    public static JsonObject Order(JsonObject order)
    {
        var customer = order["customer"] as JsonObject ?? new();
        return new JsonObject
        {
            ["id"] = PolarData.Text(order, "id"),
            ["organizationId"] = JsonData.Clone(customer["external_id"]),
            ["customerName"] = PolarData.Text(customer, "name"),
            ["customerEmail"] = PolarData.Text(customer, "email"),
            ["date"] = PolarData.Text(order, "created_at"),
            ["number"] = JsonData.Clone(order["invoice_number"]),
            ["status"] = PolarData.Text(order, "status"),
            ["paid"] = JsonData.Bool(order, "paid"),
            ["currency"] = PolarData.Text(order, "currency").ToUpperInvariant(),
            ["subtotal"] = JsonData.Int(order, "subtotal_amount"),
            ["discount"] = JsonData.Int(order, "discount_amount"),
            ["tax"] = JsonData.Int(order, "tax_amount"),
            ["total"] = JsonData.Int(order, "total_amount"),
            ["refunded"] = checked(JsonData.Int(order, "refunded_amount") + JsonData.Int(order, "refunded_tax_amount")),
            ["refundableBase"] = Math.Max(0, JsonData.Int(order, "net_amount") - JsonData.Int(order, "refunded_amount")),
            ["subscriptionId"] = JsonData.Clone(order["subscription_id"]),
            ["invoiceAvailable"] = order["invoice_number"] is not null
        };
    }
}
