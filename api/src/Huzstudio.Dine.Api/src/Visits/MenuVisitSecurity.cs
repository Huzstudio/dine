using System.Globalization;
using System.Security.Cryptography;
using System.Text;
namespace Huzstudio.Dine;

public sealed class MenuVisitSecurity
{
    private readonly byte[]? ingestion;
    private readonly byte[]? management;
    public MenuVisitSecurity(IConfiguration configuration)
    {
        ingestion = Key(configuration["Visits:IngestionKey"]);
        management = Key(configuration["Management:DineSigningKey"]);
    }
    private static byte[]? Key(string? value)
    {
        if (string.IsNullOrEmpty(value))
        {
            return null;
        }
        var bytes = Convert.FromBase64String(value);
        return bytes.Length >= 32 ? bytes : throw new InvalidOperationException("Visit keys require at least 32 random bytes.");
    }
    public bool Ingestion(HttpRequest request, string body, DateTimeOffset now) => Verify(ingestion, request.Headers["X-Visit-Time"].ToString(), request.Headers["X-Visit-Signature"].ToString(), time => $"menu-visit.write\n{time}\n{body}", now);
    public string? Actor(HttpRequest request, DateTimeOffset now)
    {
        string actor = request.Headers["X-Dine-Actor"].ToString();
        return Guid.TryParseExact(actor, "D", out _) && request.Method == "GET" && Verify(management, request.Headers["X-Dine-Time"].ToString(), request.Headers["X-Dine-Signature"].ToString(), time => $"dine-management.read\n{actor}\n{time}\nGET\n{request.Path}{request.QueryString}", now) ? actor : null;
    }
    private static bool Verify(byte[]? key, string time, string signature, Func<string, string> message, DateTimeOffset now)
    {
        if (key is null || signature.Length != 64 || !long.TryParse(time, NumberStyles.None, CultureInfo.InvariantCulture, out long seconds) || seconds < now.ToUnixTimeSeconds() - 30 || seconds > now.ToUnixTimeSeconds() + 5)
        {
            return false;
        }
        try
        {
            return CryptographicOperations.FixedTimeEquals(Convert.FromHexString(signature), HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(message(time))));
        }
        catch (FormatException) { return false; }
    }
    public string Token(string payload)
    {
        if (management is null)
        {
            throw new InvalidOperationException("Visit management is disabled.");
        }
        byte[] bytes = Encoding.UTF8.GetBytes(payload);
        return Convert.ToBase64String(bytes) + "." + Convert.ToHexString(HMACSHA256.HashData(management, Encoding.UTF8.GetBytes("menu-visits.cursor\n" + payload)));
    }
    public string? ReadToken(string token)
    {
        if (management is null || token.Length > 4096)
        {
            return null;
        }
        try
        {
            var parts = token.Split('.');
            if (parts.Length != 2 || parts[1].Length != 64)
            {
                return null;
            }
            string payload = Encoding.UTF8.GetString(Convert.FromBase64String(parts[0]));
            return CryptographicOperations.FixedTimeEquals(Convert.FromHexString(parts[1]), HMACSHA256.HashData(management, Encoding.UTF8.GetBytes("menu-visits.cursor\n" + payload))) ? payload : null;
        }
        catch (FormatException) { return null; }
    }
}
