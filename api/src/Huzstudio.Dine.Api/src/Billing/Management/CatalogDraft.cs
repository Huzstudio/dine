namespace Huzstudio.Dine;

public sealed record CatalogDraft(string Action, string? TargetId = null, string? Period = null,
    string? Name = null, string? Description = null, int? AmountMinor = null, string? Type = null,
    int? BasisPoints = null, string? Duration = null, int? DurationInMonths = null,
    string? Code = null, string[]? Periods = null, int? MaxRedemptions = null,
    int? MaxRedemptionsPerCustomer = null, DateTimeOffset? StartsAt = null, DateTimeOffset? EndsAt = null);
