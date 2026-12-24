namespace Huzstudio.Dine;

public sealed record BillingAdminQuote(Guid BusinessId, Guid OrganizationId, Guid Version, string Actor,
    string Action, string? Period, string? OrderId, long? AmountMinor, string? Currency,
    string SourceHash, DateTimeOffset ExpiresAt);
