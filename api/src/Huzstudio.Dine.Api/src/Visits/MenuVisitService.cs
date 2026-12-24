using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public sealed class MenuVisitService(DineDbContext db, PublicService site)
{
    public async Task<bool> RecordAsync(MenuVisitInput input, CancellationToken ct)
    {
        if (input.Id == Guid.Empty || input.Visitor == Guid.Empty || input.MenuId == Guid.Empty || input.Hostname.Length > 253 || input.UserAgent.Length > 512)
        {
            throw new DineFault(400, "invalid_request");
        }
        var restaurant = await site.SiteAsync(input.Hostname, ct);
        if (restaurant is null || !Guid.TryParse(restaurant["restaurant_id"]?.GetValue<string>(), out var restaurantId) || (await site.MenusAsync(restaurantId, input.MenuId, ct)).Count == 0)
        {
            return false;
        }
        var row = new MenuVisitRow
        {
            Id = input.Id,
            RestaurantId = restaurantId,
            MenuId = input.MenuId,
            Visitor = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{restaurantId:D}:{input.Visitor:D}"))).ToLowerInvariant(),
            Hostname = input.Hostname,
            CreatedAt = DateTimeOffset.UtcNow
        };
        string ua = input.UserAgent.ToLowerInvariant();
        row.Device = ua.Contains("bot") || ua.Contains("crawler") || ua.Contains("spider") ? "bot" : ua.Contains("ipad") || ua.Contains("tablet") ? "tablet" : ua.Contains("mobi") || ua.Contains("iphone") || ua.Contains("android") ? "mobile" : ua.Length > 0 ? "desktop" : "unknown";
        row.Browser = ua.Contains("edg/") ? "Edge" : ua.Contains("opr/") ? "Opera" : ua.Contains("firefox") || ua.Contains("fxios") ? "Firefox" : ua.Contains("chrome") || ua.Contains("crios") ? "Chrome" : ua.Contains("safari") ? "Safari" : "unknown";
        row.Os = ua.Contains("iphone") || ua.Contains("ipad") ? "iOS" : ua.Contains("android") ? "Android" : ua.Contains("windows") ? "Windows" : ua.Contains("mac os") ? "macOS" : ua.Contains("linux") ? "Linux" : "unknown";
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        int inserted = await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO \"MenuVisits\" (\"Id\", \"RestaurantId\", \"MenuId\", \"Visitor\", \"Hostname\", \"Device\", \"Browser\", \"Os\", \"CreatedAt\") VALUES ({row.Id}, {row.RestaurantId}, {row.MenuId}, {row.Visitor}, {row.Hostname}, {row.Device}, {row.Browser}, {row.Os}, {row.CreatedAt}) ON CONFLICT (\"Id\") DO NOTHING", ct);
        if (inserted == 1)
        {
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO \"MenuVisitTotals\" (\"MenuId\", \"RestaurantId\", \"Count\") VALUES ({row.MenuId}, {row.RestaurantId}, 1) ON CONFLICT (\"MenuId\") DO UPDATE SET \"Count\" = \"MenuVisitTotals\".\"Count\" + 1", ct);
        }
        await transaction.CommitAsync(ct);
        return true;
    }
    public static async Task<int> PruneAsync(DineDbContext database, DateTimeOffset now, CancellationToken ct) => await database.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM \"MenuVisits\" WHERE \"Id\" IN (SELECT \"Id\" FROM \"MenuVisits\" WHERE \"CreatedAt\" < {now.AddDays(-30)} ORDER BY \"CreatedAt\" LIMIT 5000)", ct);
}
