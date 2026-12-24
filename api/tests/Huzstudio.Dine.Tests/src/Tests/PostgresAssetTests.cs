using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class PostgresAssetTests
{
    [TestMethod]
    public async Task Unused_candidates_preserve_seven_day_grace_and_are_bounded_without_a_total_asset_ceiling()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        var ws = await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization);
        for (int i = 0; i < 1100; i++)
        {
            f.Database.Assets.Add(new()
            {
                OrganizationId = f.Organization,
                RestaurantId = ws.Id,
                Key = $"dine/{ws.Id}/product/{Guid.NewGuid()}.webp",
                Kind = "product",
                Size = 100,
                CreatedAt = DateTimeOffset.UtcNow.AddDays(-8)
            });
        }
        string fresh = $"dine/{ws.Id}/product/{Guid.NewGuid()}.webp";
        f.Database.Assets.Add(new()
        {
            OrganizationId = f.Organization,
            RestaurantId = ws.Id,
            Key = fresh,
            Kind = "product",
            Size = 100,
            CreatedAt = DateTimeOffset.UtcNow
        });
        await f.Database.SaveChangesAsync();
        var media = new MediaService(f.Database, f.Menus, new ConfigurationBuilder().Build(), new PublicService(f.Database, new AllowedPublicationAccess()));
        var candidates = await media.UnusedAsync(f.Organization, CancellationToken.None);
        Assert.AreEqual(50, candidates.Count);
        Assert.IsFalse(candidates.Any(item => JsonData.Text(JsonData.Obj(item), "path") == fresh[5..]));
    }
}
