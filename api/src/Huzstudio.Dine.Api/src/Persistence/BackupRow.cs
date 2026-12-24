namespace Huzstudio.Dine;

public sealed class BackupRow
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrganizationId
    {
        get; set;
    }
    public Guid RestaurantId
    {
        get; set;
    }
    public Guid SourceMenu
    {
        get; set;
    }
    public string Name { get; set; } = "";
    public string Reason { get; set; } = "manual";
    public string Payload { get; set; } = "{}";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? RestoredAt
    {
        get; set;
    }
}
