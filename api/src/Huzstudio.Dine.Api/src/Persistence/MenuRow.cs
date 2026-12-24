namespace Huzstudio.Dine;

public sealed class MenuRow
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
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Currency { get; set; } = "TRY";
    public bool IsActive { get; set; } = true;
    public int SortOrder
    {
        get; set;
    }
    public int CategoryCount
    {
        get; set;
    }
    public int ProductCount
    {
        get; set;
    }
    public bool MenuReady
    {
        get; set;
    }
    public string Draft { get; set; } = "{}";
    public Guid Version { get; set; } = Guid.NewGuid();
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
