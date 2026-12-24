namespace Huzstudio.Dine;

public sealed class PublicationRow
{
    public Guid MenuId
    {
        get; set;
    }
    public Guid RestaurantId
    {
        get; set;
    }
    public Guid OrganizationId
    {
        get; set;
    }
    public int Revision
    {
        get; set;
    }
    public int Version
    {
        get; set;
    }
    public bool IsPublished
    {
        get; set;
    }
    public bool IsDefault
    {
        get; set;
    }
    public string SourceToken { get; set; } = "";
    public string Snapshot { get; set; } = "{}";
    public DateTimeOffset PublishedAt { get; set; } = DateTimeOffset.UtcNow;
}
