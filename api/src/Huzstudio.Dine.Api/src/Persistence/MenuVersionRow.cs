namespace Huzstudio.Dine;

public sealed class MenuVersionRow
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid MenuId
    {
        get; set;
    }
    public Guid OrganizationId
    {
        get; set;
    }
    public int Version
    {
        get; set;
    }
    public string Snapshot { get; set; } = "{}";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
