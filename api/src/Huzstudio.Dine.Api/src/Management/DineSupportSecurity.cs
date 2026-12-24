using System.Globalization;
using System.Security.Cryptography;
using System.Text;
namespace Huzstudio.Dine;

public static class DineSupportSecurity
{
    public static string Message(string actor, string time, string method, string path, string command, string reason, byte[] body) =>
        $"dine-support.v1\n{actor}\n{time}\n{method}\n{path}\n{command}\n{reason}\n{Convert.ToHexString(SHA256.HashData(body))}";
    public static string? Actor(HttpRequest request, byte[] body, IConfiguration config)
    {
        string? secret = config["Management:DineSigningKey"];
        string actor = request.Headers["X-Dine-Actor"].ToString(), time = request.Headers["X-Dine-Time"].ToString(), signature = request.Headers["X-Dine-Signature"].ToString();
        if (string.IsNullOrEmpty(secret) || !Guid.TryParseExact(actor, "D", out _) || !long.TryParse(time, NumberStyles.None, CultureInfo.InvariantCulture, out long seconds) || seconds < DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 30 || seconds > DateTimeOffset.UtcNow.ToUnixTimeSeconds() + 5 || signature.Length != 64)
            return null;
        try
        {
            return CryptographicOperations.FixedTimeEquals(Convert.FromHexString(signature), HMACSHA256.HashData(Convert.FromBase64String(secret), Encoding.UTF8.GetBytes(Message(actor, time, request.Method, request.Path + request.QueryString, request.Headers["X-Dine-Command"].ToString(), request.Headers["X-Dine-Reason"].ToString(), body)))) ? actor : null;
        }
        catch (FormatException) { return null; }
    }
}
