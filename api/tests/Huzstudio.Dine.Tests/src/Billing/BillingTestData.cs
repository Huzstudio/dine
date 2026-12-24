using System.Text.Json.Nodes;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;

namespace Huzstudio.Dine.Tests;

internal static class BillingTestData
{
    internal const string Monthly = "41000000-0000-0000-0000-000000000001";
    internal const string Annual = "41000000-0000-0000-0000-000000000002";
    internal const string Subscription = "41000000-0000-0000-0000-000000000003";
    internal const string Customer = "41000000-0000-0000-0000-000000000004";
    internal const string Checkout = "41000000-0000-0000-0000-000000000005";
    internal const string Order = "41000000-0000-0000-0000-000000000006";
    internal static PolarOptions Options => new("sandbox", "Synthetic-merchant-credential", "Synthetic-webhook-secret", Monthly, Annual, false);
    internal static JsonObject Product(string period, int amount = 129900) => new()
    {
        ["id"] = period == "monthly" ? Monthly : Annual,
        ["is_recurring"] = true,
        ["is_archived"] = false,
        ["recurring_interval"] = period == "monthly" ? "month" : "year",
        ["recurring_interval_count"] = 1,
        ["prices"] = new JsonArray(new JsonObject { ["amount_type"] = "fixed", ["price_amount"] = amount, ["price_currency"] = "try", ["is_archived"] = false })
    };
    internal static JsonObject CurrentSubscription(Guid organization) => new()
    {
        ["id"] = Subscription,
        ["product_id"] = Monthly,
        ["customer_id"] = Customer,
        ["customer"] = new JsonObject { ["id"] = Customer, ["external_id"] = organization.ToString() },
        ["status"] = "active",
        ["cancel_at_period_end"] = false,
        ["current_period_end"] = DateTimeOffset.UtcNow.AddMonths(1).ToString("O"),
        ["created_at"] = "2026-01-01T00:00:00Z",
        ["modified_at"] = "2026-10-24T17:00:00Z",
        ["checkout_id"] = Checkout,
        ["amount"] = 12990,
        ["currency"] = "try"
    };
    internal static JsonObject Session(Guid organization) => new()
    {
        ["customer_id"] = Customer,
        ["customer"] = new JsonObject { ["external_id"] = organization.ToString() },
        ["token"] = "Synthetic-customer-session-credential",
        ["customer_portal_url"] = "https://sandbox.polar.sh/purchases/subscriptions"
    };
    internal static JsonObject OrderData() => new()
    {
        ["id"] = Order,
        ["customer_id"] = Customer,
        ["product_id"] = Monthly,
        ["invoice_number"] = "SYNTHETIC-001",
        ["created_at"] = "2026-10-24T17:00:00Z",
        ["status"] = "paid",
        ["paid"] = true,
        ["total_amount"] = 1100,
        ["tax_amount"] = 100,
        ["refunded_amount"] = 200,
        ["refunded_tax_amount"] = 20,
        ["currency"] = "try",
        ["billing_name"] = "Synthetic customer",
        ["billing_address"] = new JsonObject { ["country"] = "TR", ["line1"] = "Synthetic street" }
    };
    internal static BillingService Service(DineDbContext database, BillingHttpHandler handler, IDataProtectionProvider? protection = null, IConfiguration? configuration = null) => new(
        database, new PolarClient(new HttpClient(handler, false), Options), Options,
        new DineOptions("unused", new("https://identity.example.invalid/"), "Synthetic-introspection-credential", new("https://platform.example.invalid/"), "Synthetic-platform-credential", "https://dine.example.invalid"),
        protection ?? new EphemeralDataProtectionProvider(), new BillingHttpClientFactory(handler), configuration ?? new ConfigurationBuilder().Build());
}
