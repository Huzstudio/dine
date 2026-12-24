using System.Globalization;
using System.Text;
using System.Text.Json;
using Huzstudio.AspNetCore;
using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public static class MenuVisitEndpoints
{
    public static void AddMenuVisits(this WebApplicationBuilder builder)
    {
        builder.Services.AddSingleton(new MenuVisitSecurity(builder.Configuration));
        builder.Services.AddScoped<MenuVisitService>();
        builder.Services.AddHostedService<MenuVisitRetention>();
    }
    public static void MapMenuVisits(this WebApplication app)
    {
        app.MapPost("/dine/v1/public/menu-visits", async (HttpContext http, MenuVisitSecurity security, MenuVisitService service, CancellationToken ct) =>
        {
            if (!http.Request.HasJsonContentType())
            {
                return Results.StatusCode(415);
            }
            using var buffer = new MemoryStream();
            byte[] chunk = new byte[1024];
            int length;
            while ((length = await http.Request.Body.ReadAsync(chunk, ct)) > 0)
            {
                if (buffer.Length + length > 4096)
                {
                    return Results.StatusCode(413);
                }
                await buffer.WriteAsync(chunk.AsMemory(0, length), ct);
            }
            string body = Encoding.UTF8.GetString(buffer.ToArray());
            if (!security.Ingestion(http.Request, body, DateTimeOffset.UtcNow))
            {
                return Results.Unauthorized();
            }
            MenuVisitInput? input;
            try
            {
                input = JsonSerializer.Deserialize<MenuVisitInput>(body, new JsonSerializerOptions(JsonSerializerDefaults.Web));
            }
            catch (JsonException) { return Results.BadRequest(); }
            if (input is null || input.Hostname is null || input.UserAgent is null)
            {
                return Results.BadRequest();
            }
            return await service.RecordAsync(input, ct) ? Results.NoContent() : Results.NotFound();
        });
        foreach (string kind in new[] { "visits", "visit-totals" })
        {
            app.MapGet("/internal/admin/v1/dine/" + kind, async (HttpContext http, MenuVisitSecurity security, DineDbContext db, CancellationToken ct) =>
            {
                var now = DateTimeOffset.UtcNow;
                string? actor = security.Actor(http.Request, now);
                if (actor is null)
                {
                    return Results.Unauthorized();
                }
                http.Response.Headers.CacheControl = "no-store";
                return await ListAsync(http, security, db, actor, kind, now, ct);
            });
        }
    }
    private static async Task<Dictionary<Guid, string>> BusinessNamesAsync(DineDbContext db, Guid[] ids, CancellationToken ct)
    {
        var domains = await db.Domains.AsNoTracking().Where(x => ids.Contains(x.RestaurantId)).Select(x => new { x.RestaurantId, x.PublishedBusiness }).ToArrayAsync(ct);
        return domains.ToDictionary(x => x.RestaurantId, x => JsonData.Text(JsonData.Object(x.PublishedBusiness), "company_name", "İsimsiz işletme"));
    }
    private static async Task<IResult> ListAsync(HttpContext http, MenuVisitSecurity security, DineDbContext db, string actor, string kind, DateTimeOffset now, CancellationToken ct)
    {
        var q = http.Request.Query;
        if (q.Keys.Any(key => key is not ("restaurantId" or "menuId" or "hostname" or "menuName" or "visitor" or "device" or "from" or "to" or "pageSize" or "cursor")) || q.Any(x => x.Value.Count != 1))
        {
            return Results.BadRequest();
        }
        int size = q.ContainsKey("pageSize") ? int.TryParse(q["pageSize"], out int number) ? number : 0 : 25;
        if (size < 1 || size > 100)
        {
            return Results.BadRequest();
        }
        string hostname = q["hostname"].ToString().Trim().ToLowerInvariant(), menuName = q["menuName"].ToString().Trim();
        if (hostname.Length > 253 || menuName.Length > 100)
        {
            return Results.BadRequest();
        }
        Guid? restaurant = null, menu = null;
        if (q.ContainsKey("restaurantId"))
        {
            if (!Guid.TryParse(q["restaurantId"], out var id))
            {
                return Results.BadRequest();
            }
            restaurant = id;
        }
        if (q.ContainsKey("menuId"))
        {
            if (!Guid.TryParse(q["menuId"], out var id))
            {
                return Results.BadRequest();
            }
            menu = id;
        }
        string visitor = q["visitor"].ToString(), device = q["device"].ToString();
        if (visitor.Length > 0 && (visitor.Length != 64 || visitor.Any(c => !char.IsAsciiHexDigit(c))) || device.Length > 0 && device is not ("mobile" or "tablet" or "desktop" or "bot" or "unknown"))
        {
            return Results.BadRequest();
        }
        var from = now.AddDays(-30);
        var to = now;
        if (q.ContainsKey("from"))
        {
            if (!DateTimeOffset.TryParse(q["from"], CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var value))
            {
                return Results.BadRequest();
            }
            from = value.ToUniversalTime() > from ? value.ToUniversalTime() : from;
        }
        if (q.ContainsKey("to"))
        {
            if (!DateTimeOffset.TryParse(q["to"], CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var value))
            {
                return Results.BadRequest();
            }
            to = value.ToUniversalTime() < now ? value.ToUniversalTime() : now;
        }
        if (from > to || kind == "visit-totals" && (visitor.Length > 0 || device.Length > 0 || q.ContainsKey("from") || q.ContainsKey("to")))
        {
            return Results.BadRequest();
        }
        string filter = JsonSerializer.Serialize(new
        {
            restaurant,
            menu,
            hostname,
            menuName,
            visitor,
            device,
            From = q["from"].ToString(),
            To = q["to"].ToString()
        });
        MenuVisitCursor? after = null;
        if (q.ContainsKey("cursor"))
        {
            string? payload = security.ReadToken(q["cursor"].ToString());
            try
            {
                after = payload is null ? null : JsonSerializer.Deserialize<MenuVisitCursor>(payload);
            }
            catch (JsonException) { return Results.BadRequest(); }
            if (after is null || after.Actor != actor || after.Filter != filter || after.Size != size || after.Kind != kind || after.Expires <= now || after.Expires > now.AddMinutes(15))
            {
                return Results.BadRequest();
            }
        }
        if (kind == "visit-totals")
        {
            var totals = db.Set<MenuVisitTotal>().AsNoTracking().Where(x => (!restaurant.HasValue || x.RestaurantId == restaurant) && (!menu.HasValue || x.MenuId == menu));
            if (hostname.Length > 0)
            {
                totals = totals.Where(x => db.Domains.Any(d => d.RestaurantId == x.RestaurantId && (d.CustomDomain == hostname || d.VerifiedPlatformUrl == "https://" + hostname || d.VerifiedPlatformUrl == "http://" + hostname)));
            }
            if (menuName.Length > 0)
            {
                totals = totals.Where(x => db.Menus.Any(m => m.Id == x.MenuId && m.Name.Contains(menuName)));
            }
            if (after is not null)
            {
                totals = totals.Where(x => x.MenuId.CompareTo(after.Id) > 0);
            }
            var rows = await totals.OrderBy(x => x.MenuId).Take(size + 1).Select(x => new
            {
                x.MenuId,
                x.RestaurantId,
                x.Count,
                LastVisitedAt = db.Set<MenuVisitRow>().Where(v => v.MenuId == x.MenuId && v.RestaurantId == x.RestaurantId && v.CreatedAt >= now.AddDays(-30) && v.CreatedAt <= now).Max(v => (DateTimeOffset?)v.CreatedAt),
                VisitorCount = db.Set<MenuVisitRow>().Where(v => v.MenuId == x.MenuId && v.RestaurantId == x.RestaurantId && v.CreatedAt >= now.AddDays(-30) && v.CreatedAt <= now).Select(v => v.Visitor).Distinct().Count(),
                Menu = db.Menus.Where(m => m.Id == x.MenuId).Select(m => m.Name).FirstOrDefault()
            }).ToArrayAsync(ct);
            string? next = rows.Length > size ? security.Token(JsonSerializer.Serialize(new MenuVisitCursor(actor, filter, size, kind, now.AddMinutes(15), now, rows[size - 1].MenuId))) : null;
            var names = await BusinessNamesAsync(db, rows.Take(size).Select(x => x.RestaurantId).ToArray(), ct);
            return HuzstudioApiResults.Json(new
            {
                items = rows.Take(size).Select(x => new { x.MenuId, x.RestaurantId, x.Count, x.LastVisitedAt, x.VisitorCount, x.Menu, BusinessName = names.GetValueOrDefault(x.RestaurantId, "Silinmiş işletme") }),
                nextCursor = next
            });
        }
        var visits = db.Set<MenuVisitRow>().AsNoTracking().Where(x => x.CreatedAt >= from && x.CreatedAt <= to && (!restaurant.HasValue || x.RestaurantId == restaurant) && (!menu.HasValue || x.MenuId == menu) && (visitor == "" || x.Visitor == visitor) && (device == "" || x.Device == device));
        if (hostname.Length > 0)
        {
            visits = visits.Where(x => x.Hostname == hostname);
        }
        if (menuName.Length > 0)
        {
            visits = visits.Where(x => db.Menus.Any(m => m.Id == x.MenuId && m.Name.Contains(menuName)));
        }
        if (after is not null)
        {
            visits = visits.Where(x => x.CreatedAt < after.At || x.CreatedAt == after.At && x.Id.CompareTo(after.Id) < 0);
        }
        var page = await visits.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id).Take(size + 1).Select(x => new
        {
            x.Id,
            x.RestaurantId,
            x.MenuId,
            x.Visitor,
            x.Hostname,
            x.Device,
            x.Browser,
            x.Os,
            x.CreatedAt,
            Menu = db.Menus.Where(m => m.Id == x.MenuId).Select(m => m.Name).FirstOrDefault(),
            VisitorCount = db.Set<MenuVisitRow>().LongCount(v => v.RestaurantId == x.RestaurantId && v.Visitor == x.Visitor && v.CreatedAt >= now.AddDays(-30))
        }).ToArrayAsync(ct);
        string? continuation = page.Length > size ? security.Token(JsonSerializer.Serialize(new MenuVisitCursor(actor, filter, size, kind, now.AddMinutes(15), page[size - 1].CreatedAt, page[size - 1].Id))) : null;
        var businesses = await BusinessNamesAsync(db, page.Take(size).Select(x => x.RestaurantId).ToArray(), ct);
        return HuzstudioApiResults.Json(new
        {
            items = page.Take(size).Select(x => new { x.Id, x.RestaurantId, x.MenuId, x.Visitor, x.Hostname, x.Device, x.Browser, x.Os, x.CreatedAt, x.Menu, x.VisitorCount, BusinessName = businesses.GetValueOrDefault(x.RestaurantId, "Silinmiş işletme") }),
            nextCursor = continuation
        });
    }
}
