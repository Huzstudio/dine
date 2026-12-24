using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace Huzstudio.Dine;

/// <summary>Polar/Standard Webhooks v1 signature contract, matching the pinned 2026-10 SDK.</summary>
public static class PolarWebhook
{
    public static bool Verify(string secret, string id, string timestamp, string signatures, byte[] body, DateTimeOffset now)
    {
        if (string.IsNullOrWhiteSpace(secret) || id.Length is < 1 or > 256 || timestamp.Length is < 1 or > 20 || signatures.Length is < 1 or > 4096 || body.Length > 1024 * 1024 || timestamp.Any(c => !char.IsAsciiDigit(c)) || !long.TryParse(timestamp, NumberStyles.None, CultureInfo.InvariantCulture, out long seconds))
        {
            return false;
        }
        long difference = now.ToUnixTimeSeconds() - seconds;
        if (difference is < -300 or > 300)
        {
            return false;
        }
        var keys = new List<byte[]> { Encoding.UTF8.GetBytes(secret) };
        string remainder = secret.StartsWith("whsec_", StringComparison.Ordinal) ? secret[6..] : secret;
        try
        {
            byte[] decoded = Convert.FromBase64String(remainder);
            if (decoded.Length > 0)
            {
                keys.Add(decoded);
            }
        }
        catch (FormatException) { }
        byte[] prefix = Encoding.UTF8.GetBytes(id + "." + seconds.ToString(CultureInfo.InvariantCulture) + ".");
        byte[] signed = new byte[prefix.Length + body.Length];
        prefix.CopyTo(signed, 0);
        body.CopyTo(signed, prefix.Length);
        foreach (string entry in signatures.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            if (!entry.StartsWith("v1,", StringComparison.Ordinal))
            {
                continue;
            }
            byte[] supplied;
            try
            {
                supplied = Convert.FromBase64String(entry[3..]);
            }
            catch (FormatException) { continue; }
            if (supplied.Length != 32)
            {
                continue;
            }
            foreach (byte[] key in keys)
            {
                if (CryptographicOperations.FixedTimeEquals(HMACSHA256.HashData(key, signed), supplied))
                {
                    return true;
                }
            }
        }
        return false;
    }
}
