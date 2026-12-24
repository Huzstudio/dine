using Npgsql;
namespace Huzstudio.Dine;

public sealed record DineOptions(string ConnectionString, Uri Issuer, string IntrospectionSecret, Uri Platform, string ServiceKey, string PublicOrigin)
{
    public const string Audience = "huzstudio.dine.api";
    public const string Scope = "huzstudio.dine";
    public static DineOptions Load(IConfiguration config, bool development, bool migration)
    {
        string? raw = config[migration ? "Dine:MigrationConnectionString" : "Dine:RuntimeConnectionString"];
        if (string.IsNullOrWhiteSpace(raw))
        {
            throw new InvalidOperationException("Dine database connection is required.");
        }
        NpgsqlConnectionStringBuilder connection;
        try
        {
            connection = new(raw);
        }
        catch (ArgumentException) { throw new InvalidOperationException("Dine database connection is invalid."); }
        if (string.IsNullOrWhiteSpace(connection.Host) || string.IsNullOrWhiteSpace(connection.Database) || string.IsNullOrWhiteSpace(connection.Username) || string.IsNullOrEmpty(connection.Password) || !development && connection.SslMode != SslMode.VerifyFull)
        {
            throw new InvalidOperationException("Dine database requires explicit credentials and production VerifyFull TLS.");
        }
        connection.MaxPoolSize = 10;
        connection.Timeout = 3;
        connection.CommandTimeout = 5;
        connection.IncludeErrorDetail = false;
        connection.LogParameters = false;
        connection.Multiplexing = false;
        if (migration)
        {
            return new(connection.ConnectionString, new("https://unused.invalid"), "", new("https://unused.invalid"), "", "");
        }
        var issuer = Origin(config["Dine:Issuer"], development);
        var platform = Origin(config["Dine:PlatformOrigin"], development);
        var publicOrigin = Origin(config["Dine:PublicOrigin"] ?? "https://dine.huzstudio.com", development);
        string secret = config["Dine:IntrospectionSecret"] ?? "", key = config["ProductAccess:DineServiceKey"] ?? "";
        if (secret.Trim().Length < 32 || key.Trim().Length < 32 || secret == key)
        {
            throw new InvalidOperationException("Independent Dine introspection and product access credentials are required.");
        }
        return new(connection.ConnectionString, issuer, secret, platform, key, publicOrigin.GetLeftPart(UriPartial.Authority));
    }
    public static Uri Origin(string? value, bool development)
    {
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.UserInfo.Length > 0 || uri.AbsolutePath != "/" || uri.Query.Length > 0 || uri.Fragment.Length > 0 || uri.Scheme != "https" && !(development && uri.IsLoopback && uri.Scheme == "http"))
        {
            throw new InvalidOperationException("A trusted service origin is required.");
        }
        return uri;
    }
}
