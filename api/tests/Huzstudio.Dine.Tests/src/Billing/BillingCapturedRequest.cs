namespace Huzstudio.Dine.Tests;

internal sealed record BillingCapturedRequest(string Method, Uri Uri, string? Authorization, string? Version, string Body);
