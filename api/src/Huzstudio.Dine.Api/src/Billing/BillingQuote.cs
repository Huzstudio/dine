namespace Huzstudio.Dine;

public sealed record BillingQuote(string SubscriptionId, string UpdatedAt, string NextBilledAt, string Amount, string Currency);
