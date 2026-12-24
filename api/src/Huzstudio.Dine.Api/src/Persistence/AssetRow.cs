namespace Huzstudio.Dine;

public sealed class AssetRow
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
    public string Kind { get; set; } = "";
    public string Key { get; set; } = "";
    public long Size
    {
        get; set;
    }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ClaimedAt
    {
        get; set;
    }
}
