using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
namespace Huzstudio.Dine;

public sealed class DineDesignFactory : IDesignTimeDbContextFactory<DineDbContext>
{
    public DineDbContext CreateDbContext(string[] args) => new(new DbContextOptionsBuilder<DineDbContext>().UseNpgsql("Host=localhost;Database=design_only;Username=design_only;Password=unused").Options);
}
