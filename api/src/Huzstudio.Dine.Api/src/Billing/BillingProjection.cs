using System.Text.Json.Nodes;

namespace Huzstudio.Dine;

public static class BillingProjection
{
    public static JsonObject Empty(int page) => new() { ["subscription"] = null, ["customer"] = null, ["card"] = null, ["methods_count"] = 0, ["orders"] = new JsonArray(), ["page"] = page, ["pages"] = 1, ["total"] = 0, ["unavailable"] = false };
    public static void Owns(JsonObject subscription, Guid organization, string? customerId = null)
    {
        var customer = JsonData.Obj(subscription["customer"]);
        if (PolarData.Text(customer, "external_id") != organization.ToString() || (customerId is not null && PolarData.Text(subscription, "customer_id") != customerId))
        {
            throw JsonData.Missing();
        }
    }
    public static JsonObject Price(JsonObject product, string period)
    {
        if (JsonData.Bool(product, "is_archived") || !JsonData.Bool(product, "is_recurring") || PolarData.Text(product, "recurring_interval") != (period == "monthly" ? "month" : "year") || JsonData.Int(product, "recurring_interval_count", 1) != 1 || product["trial_interval"] is not null)
        {
            throw PolarOptions.Unconfigured();
        }
        var prices = JsonData.Array(product["prices"]).Select(JsonData.Obj).Where(price => !JsonData.Bool(price, "is_archived")).ToArray();
        if (prices.Length != 1 || PolarData.Text(prices[0], "amount_type") != "fixed" || JsonData.Int(prices[0], "price_amount", -1) < 0)
        {
            throw PolarOptions.Unconfigured();
        }
        string currency = PolarData.Text(prices[0], "price_currency").ToUpperInvariant();
        if (currency.Length != 3 || currency.Any(c => !char.IsAsciiLetterUpper(c)))
        {
            throw PolarOptions.Unconfigured();
        }
        return new()
        {
            ["amount"] = JsonData.Int(prices[0], "price_amount"),
            ["currency"] = currency
        };
    }
    public static JsonObject Snapshot(JsonObject subscription, PolarOptions options)
    {
        string status = PolarData.Text(subscription, "status"), end = PolarData.Text(subscription, "current_period_end");
        bool cancel = JsonData.Bool(subscription, "cancel_at_period_end");
        var pending = subscription["pending_update"] as JsonObject;
        return new()
        {
            ["plan"] = PolarData.Text(subscription, "product_id") == options.Product("annual") ? "annual" : "monthly",
            ["status"] = status == "active" && end.Length > 0 && subscription["ended_at"] is null ? "active" : "inactive",
            ["expires_at"] = end.Length == 0 ? null : end,
            ["polar_status"] = status,
            ["polar_subscription_id"] = PolarData.Text(subscription, "id"),
            ["polar_customer_id"] = PolarData.Text(subscription, "customer_id"),
            ["polar_subscription_created_at"] = PolarData.Text(subscription, "created_at"),
            ["polar_event_at"] = PolarData.Text(subscription, "modified_at", PolarData.Text(subscription, "created_at")),
            ["next_billed_at"] = cancel ? null : end,
            ["scheduled_change"] = cancel ? new JsonObject { ["action"] = "cancel", ["effective_at"] = end } : null,
            ["pending_plan"] = pending is null ? null : PolarData.Text(pending, "product_id") == options.Product("annual") ? "annual" : PolarData.Text(pending, "product_id") == options.Product("monthly") ? "monthly" : null,
            ["pending_plan_at"] = JsonData.Clone(pending?["applies_at"])
        };
    }
    public static JsonObject Overview(JsonObject subscription, JsonObject customer, JsonObject methods, JsonObject orders, JsonObject session, PolarOptions options, int page)
    {
        string customerId = PolarData.Text(session, "customer_id");
        if (PolarData.Text(customer, "id") != customerId || JsonData.Array(orders["items"]).Select(JsonData.Obj).Any(order => PolarData.Text(order, "customer_id") != customerId || !options.IsProduct(PolarData.Text(order, "product_id"))))
        {
            throw JsonData.Missing();
        }
        var methodList = JsonData.Array(methods["items"]).Select(JsonData.Obj).ToArray();
        var method = methodList.FirstOrDefault(item => PolarData.Text(item, "id") == PolarData.Text(customer, "default_payment_method_id")) ?? (methodList.Length == 1 ? methodList[0] : null);
        var address = customer["billing_address"] as JsonObject;
        var lines = new JsonArray();
        if (address is not null)
        {
            foreach (string line in new[] { PolarData.Text(address, "line1"), PolarData.Text(address, "line2"), (PolarData.Text(address, "postal_code") + " " + PolarData.Text(address, "city")).Trim(), PolarData.Text(address, "state"), PolarData.Text(address, "country") }.Where(line => line.Length > 0))
            {
                lines.Add(line);
            }
        }
        var pending = subscription["pending_update"] as JsonObject;
        var pagination = JsonData.Obj(orders["pagination"]);
        var metadata = method?["method_metadata"] as JsonObject;
        var taxes = customer["tax_id"] as JsonArray;
        return new()
        {
            ["subscription"] = new JsonObject { ["plan"] = PolarData.Text(subscription, "product_id") == options.Product("annual") ? "annual" : "monthly", ["status"] = PolarData.Text(subscription, "status"), ["amount"] = JsonData.Int(subscription, "amount"), ["currency"] = PolarData.Text(subscription, "currency"), ["period_end"] = PolarData.Text(subscription, "current_period_end"), ["cancel_at_period_end"] = JsonData.Bool(subscription, "cancel_at_period_end"), ["pending_annual_at"] = pending is not null && PolarData.Text(pending, "product_id") == options.Product("annual") ? JsonData.Clone(pending["applies_at"]) : null },
            ["customer"] = new JsonObject { ["name"] = PolarData.Text(customer, "billing_name", PolarData.Text(customer, "name")), ["email"] = PolarData.Text(customer, "email"), ["address"] = lines, ["tax_id"] = taxes is null ? null : string.Join(" · ", taxes.Where(value => value?.GetValueKind() == System.Text.Json.JsonValueKind.String).Select(value => value!.GetValue<string>())) },
            ["card"] = method is not null && PolarData.Text(method, "type") == "card" && metadata is not null ? new JsonObject { ["brand"] = PolarData.Text(metadata, "brand"), ["last4"] = PolarData.Text(metadata, "last4"), ["month"] = JsonData.Int(metadata, "exp_month"), ["year"] = JsonData.Int(metadata, "exp_year") } : null,
            ["methods_count"] = JsonData.Int(JsonData.Obj(methods["pagination"]), "total_count"),
            ["orders"] = new JsonArray(JsonData.Array(orders["items"]).Select(node => { var order = JsonData.Obj(node); return (JsonNode)new JsonObject { ["id"] = PolarData.Text(order, "id"), ["number"] = JsonData.Clone(order["invoice_number"]), ["date"] = PolarData.Text(order, "created_at"), ["description"] = order["product"] is JsonObject product ? PolarData.Text(product, "name") : PolarData.Text(order, "description"), ["status"] = PolarData.Text(order, "status"), ["paid"] = JsonData.Bool(order, "paid"), ["amount"] = JsonData.Int(order, "total_amount"), ["tax"] = JsonData.Int(order, "tax_amount"), ["refunded"] = checked(JsonData.Int(order, "refunded_amount") + JsonData.Int(order, "refunded_tax_amount")), ["currency"] = PolarData.Text(order, "currency"), ["invoice_available"] = order["invoice_number"] is not null && PolarData.Text(order, "status") != "draft" }; }).ToArray()),
            ["page"] = page,
            ["pages"] = Math.Max(1, JsonData.Int(pagination, "max_page", 1)),
            ["total"] = JsonData.Int(pagination, "total_count"),
            ["unavailable"] = false
        };
    }
}
