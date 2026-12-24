using System.Text.RegularExpressions;
namespace Huzstudio.Dine;

public sealed class DomainAddressPolicy
{
    private readonly Dictionary<string, string> domainOverrides = new(StringComparer.Ordinal);
    public bool IsLocal
    {
        get;
    }
    public string PlatformDomain
    {
        get;
    }
    public int LocalPort
    {
        get;
    }
    public static DomainAddressPolicy Default { get; } = new(new ConfigurationBuilder().Build(), false);
    public DomainAddressPolicy(IConfiguration configuration, bool development)
    {
        IsLocal = string.Equals(configuration["DomainIngress:Mode"], "Local", StringComparison.OrdinalIgnoreCase);
        if (IsLocal)
        {
            if (!development)
            {
                throw new InvalidOperationException("Local domain ingress is permitted only in Development or Testing.");
            }
            var origin = DineOptions.Origin(configuration["DomainIngress:LocalPublicOrigin"] ?? "http://localhost:3003", true);
            if (origin.Scheme != "http" || origin.Host is not ("localhost" or "127.0.0.1"))
            {
                throw new InvalidOperationException("Local public origin requires an HTTP loopback origin.");
            }
            LocalPort = origin.Port;
            PlatformDomain = "localhost";
        }
        else
        {
            PlatformDomain = configuration["DomainIngress:PlatformDomain"] ?? "huzstudio.com";
            if (PlatformDomain.Length > 180 || PlatformDomain != PlatformDomain.ToLowerInvariant() || !Regex.IsMatch(PlatformDomain, "^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}$", RegexOptions.CultureInvariant))
            {
                throw new InvalidOperationException("Domain ingress platform domain is invalid.");
            }
        }
        foreach (var entry in configuration.GetSection("DomainIngress:PlatformDomainOverrides").GetChildren())
        {
            string value = entry.Value ?? "";
            if (IsLocal || !Regex.IsMatch(entry.Key, "^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?-dine$", RegexOptions.CultureInvariant)
                || entry.Key.Length > 63 || value.Length > 180 || value != value.ToLowerInvariant()
                || !Regex.IsMatch(value, "^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,63}$", RegexOptions.CultureInvariant))
            {
                throw new InvalidOperationException("Domain ingress platform override is invalid.");
            }
            domainOverrides.Add(entry.Key, value);
        }
    }
    public string PlatformHostname(string subdomain) => subdomain + "." + domainOverrides.GetValueOrDefault(subdomain, PlatformDomain);
    public bool IsPlatformHostname(string hostname) => PlatformLabel(hostname) is not null;
    public string? PlatformLabel(string hostname)
    {
        foreach (var entry in domainOverrides)
        {
            if (hostname == entry.Key + "." + entry.Value)
            {
                return entry.Key;
            }
        }
        string suffix = "." + PlatformDomain;
        if (!hostname.EndsWith(suffix, StringComparison.Ordinal))
        {
            return null;
        }
        string label = hostname[..^suffix.Length];
        return !domainOverrides.ContainsKey(label) && label.Length <= 63
            && Regex.IsMatch(label, "^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?-dine$", RegexOptions.CultureInvariant) ? label : null;
    }
    public string PlatformUrl(string subdomain) => IsLocal ? $"http://{PlatformHostname(subdomain)}:{LocalPort}" : "https://" + PlatformHostname(subdomain);
    public bool PlatformActive(DomainRow row) => row.SubdomainActive && row.VerifiedPlatformUrl == PlatformUrl(row.Subdomain);
    public bool CustomActive(DomainRow row, bool paid = true) => !IsLocal && paid && row.DomainStatus == "active" && row.CustomDomain is not null;
    public string? PublicUrl(DomainRow row, bool customAllowed = true) => CustomActive(row, customAllowed) ? "https://" + row.CustomDomain : PlatformActive(row) ? PlatformUrl(row.Subdomain) : null;
}
