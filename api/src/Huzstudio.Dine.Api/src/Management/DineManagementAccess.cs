using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace Huzstudio.Dine;

public sealed class DineManagementAccess
{
    private readonly byte[]? key;
    public DineManagementAccess(IConfiguration configuration)
    {
        string? secret = configuration["Management:DineSigningKey"];
        if (string.IsNullOrEmpty(secret))
        {
            return;
        }
        key = Convert.FromBase64String(secret);
        if (key.Length < 32)
        {
            throw new InvalidOperationException("Dine management requires a separate 32-byte key.");
        }
    }
    public string Cursor(Guid after, string actor, string search, int size, bool issuesOnly, DateTimeOffset now)
    {
        if (key is null)
        {
            throw new InvalidOperationException("Management is disabled.");
        }
        byte[] payload = System.Text.Json.JsonSerializer.SerializeToUtf8Bytes(new DineManagementCursor(after, actor, search, size, issuesOnly, now.AddMinutes(15).ToUnixTimeSeconds()));
        return Convert.ToBase64String(payload) + "." + Convert.ToHexString(HMACSHA256.HashData(key, payload));
    }
    public Guid? ReadCursor(string cursor, string actor, string search, int size, bool issuesOnly, DateTimeOffset now)
    {
        if (key is null || cursor.Length > 4096)
        {
            return null;
        }
        try
        {
            string[] parts = cursor.Split('.');
            if (parts.Length != 2 || parts[1].Length != 64)
            {
                return null;
            }
            byte[] payload = Convert.FromBase64String(parts[0]);
            if (!CryptographicOperations.FixedTimeEquals(HMACSHA256.HashData(key, payload), Convert.FromHexString(parts[1])))
            {
                return null;
            }
            var value = System.Text.Json.JsonSerializer.Deserialize<DineManagementCursor>(payload);
            return value is not null && value.Actor == actor && value.Search == search && value.Size == size && value.IssuesOnly == issuesOnly
                && value.ExpiresAt > now.ToUnixTimeSeconds() && value.ExpiresAt <= now.AddMinutes(15).ToUnixTimeSeconds() ? value.After : null;
        }
        catch (Exception error) when (error is FormatException or System.Text.Json.JsonException) { return null; }
    }
    public string? Actor(HttpRequest request, DateTimeOffset now, string? bodyHash = null)
    {
        if (key is null || request.Method != "GET" && (request.Method != "POST" || bodyHash is null))
        {
            return null;
        }
        string actor = request.Headers["X-Dine-Actor"].ToString(), time = request.Headers["X-Dine-Time"].ToString(), signature = request.Headers["X-Dine-Signature"].ToString();
        if (!Guid.TryParseExact(actor, "D", out _) || !long.TryParse(time, NumberStyles.None, CultureInfo.InvariantCulture, out long seconds)
            || seconds < now.ToUnixTimeSeconds() - 30 || seconds > now.ToUnixTimeSeconds() + 5 || signature.Length != 64)
        {
            return null;
        }
        byte[] supplied;
        try
        {
            supplied = Convert.FromHexString(signature);
        }
        catch (FormatException) { return null; }
        string message = $"dine-management.read\n{actor}\n{time}\nGET\n{request.Path}{request.QueryString}";
        if (request.Method == "POST")
        {
            message = $"dine-billing.write\n{actor}\n{time}\nPOST\n{request.Path}{request.QueryString}\n{bodyHash}";
        }
        byte[] expected = HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(message));
        return CryptographicOperations.FixedTimeEquals(expected, supplied) ? actor : null;
    }
}
