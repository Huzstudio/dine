namespace Huzstudio.Dine;

public sealed class BillingCommandRow
{
    public Guid Id
    {
        get; set;
    }
    public Guid OrganizationId
    {
        get; set;
    }
    public string ActorId { get; set; } = "";
    public string Action { get; set; } = "";
    public string Reason { get; set; } = "";
    [System.Text.Json.Serialization.JsonIgnore]
    public string Fingerprint { get; set; } = "";
    public string Status { get; set; } = "pending";
    public string? ProviderId
    {
        get; set;
    }
    public string? TargetId
    {
        get; set;
    }
    public string? Period
    {
        get; set;
    }
    public long? AmountMinor
    {
        get; set;
    }
    public string? Currency
    {
        get; set;
    }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? CompletedAt
    {
        get; set;
    }
}
