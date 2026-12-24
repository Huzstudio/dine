namespace Huzstudio.Dine;

public sealed record DineBusinessSummary(Guid Id, Guid OrganizationId, string Name, bool OnboardingCompleted,
    string Plan, string SubscriptionStatus, int MenuCount, int PublishedMenuCount, string? Subdomain,
    bool SubdomainActive, string? CustomDomain, string? DomainStatus, DateTimeOffset CreatedAt, string[] Issues);
