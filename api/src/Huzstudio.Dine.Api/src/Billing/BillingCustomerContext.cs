using System.Text.Json.Nodes;
namespace Huzstudio.Dine;

public sealed record BillingCustomerContext(JsonObject Subscription, JsonObject Session, string Token);
