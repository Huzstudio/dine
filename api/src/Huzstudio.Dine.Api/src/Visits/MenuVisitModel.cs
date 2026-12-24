using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public static class MenuVisitModel
{
    public static void Configure(ModelBuilder model)
    {
        model.Entity<MenuVisitRow>(e =>
        {
            e.ToTable("MenuVisits");
            e.HasKey(x => x.Id);
            e.Property(x => x.Visitor).HasMaxLength(64);
            e.Property(x => x.Hostname).HasMaxLength(253);
            e.Property(x => x.Device).HasMaxLength(20);
            e.Property(x => x.Browser).HasMaxLength(20);
            e.Property(x => x.Os).HasMaxLength(20);
            e.HasIndex(x => new { x.CreatedAt, x.Id });
            e.HasIndex(x => new { x.RestaurantId, x.CreatedAt, x.Id });
            e.HasIndex(x => new { x.RestaurantId, x.Visitor, x.CreatedAt });
        });
        model.Entity<MenuVisitTotal>(e =>
        {
            e.ToTable("MenuVisitTotals");
            e.HasKey(x => x.MenuId);
            e.HasIndex(x => new { x.RestaurantId, x.MenuId });
        });
    }
}
