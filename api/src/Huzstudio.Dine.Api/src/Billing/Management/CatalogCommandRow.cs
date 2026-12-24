using System.Text.Json.Serialization;
namespace Huzstudio.Dine;

public sealed class CatalogCommandRow
{
    public Guid Id
    {
        get; set;
    }
    public string Actor { get; set; } = "";
    public string Action { get; set; } = "";
    public string? TargetId
    {
        get; set;
    }
    public string? Period
    {
        get; set;
    }
    public string Reason { get; set; } = "";
    public string Status { get; set; } = "pending";
    public string? ProviderId
    {
        get; set;
    }
    [JsonIgnore] public string Fingerprint { get; set; } = "";
    [JsonIgnore] public string Payload { get; set; } = "{}";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? CompletedAt
    {
        get; set;
    }
}
