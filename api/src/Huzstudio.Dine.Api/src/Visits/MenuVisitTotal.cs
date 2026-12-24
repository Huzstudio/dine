namespace Huzstudio.Dine;

public sealed class MenuVisitTotal
{
    public Guid MenuId
    {
        get; set;
    }
    public Guid RestaurantId
    {
        get; set;
    }
    public long Count
    {
        get; set;
    }
}
