namespace Huzstudio.Dine;

public sealed record BillingAdminRequest(Guid CommandId, string Action, string Token, string Reason);
