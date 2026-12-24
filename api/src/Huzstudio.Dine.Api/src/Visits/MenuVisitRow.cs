namespace Huzstudio.Dine;

public sealed class MenuVisitRow
{
    public Guid Id
    {
        get; set;
    }
    public Guid RestaurantId
    {
        get; set;
    }
    public Guid MenuId
    {
        get; set;
    }
    public string Visitor { get; set; } = "";
    public string Hostname { get; set; } = "";
    public string Device { get; set; } = "unknown";
    public string Browser { get; set; } = "unknown";
    public string Os { get; set; } = "unknown";
    public DateTimeOffset CreatedAt
    {
        get; set;
    }
}
