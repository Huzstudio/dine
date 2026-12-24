using System.Net;
using System.Net.Sockets;
using System.Text.Json.Nodes;
namespace Huzstudio.Dine;

public sealed class ManualDomainVerifier(IManualDomainNetwork network, IConfiguration config, IHostEnvironment environment)
{
    public bool Configured => (config.GetSection("DomainIngress:PublicAddresses").Get<string[]>() ?? []).Any(value => !string.IsNullOrWhiteSpace(value)) || !string.IsNullOrWhiteSpace(config["DomainIngress:TargetIPv4"]) || !string.IsNullOrWhiteSpace(config["DomainIngress:TargetCname"]);
    public async Task<JsonObject> InspectAsync(string hostname, string verification, CancellationToken ct)
    {
        if (!Configured)
        {
            throw new DineFault(503, "dine.domain_ingress_unconfigured");
        }
        bool local = config.GetValue<bool>("DomainIngress:AllowLocalProbes") && (environment.IsDevelopment() || environment.IsEnvironment("Testing"));
        var configured = (config.GetSection("DomainIngress:PublicAddresses").Get<string[]>() ?? []).Where(value => !string.IsNullOrWhiteSpace(value)).ToArray();
        if (config["DomainIngress:TargetIPv4"] is { Length: > 0 } ipv4)
        {
            configured = [.. configured, ipv4];
        }
        if (configured.Length > 32)
        {
            throw new DineFault(503, "dine.domain_ingress_unconfigured");
        }
        var expected = new HashSet<IPAddress>();
        foreach (string item in configured)
        {
            if (!IPAddress.TryParse(item, out var address) || !Allowed(address, local))
            {
                throw new DineFault(503, "dine.domain_ingress_unconfigured");
            }
            expected.Add(ManualDomainNetwork.Normalize(address));
        }
        string cname = config["DomainIngress:TargetCname"] ?? "";
        if (cname.Length > 0)
        {
            if (Uri.CheckHostName(cname) != UriHostNameType.Dns || cname.Length > 253)
            {
                throw new DineFault(503, "dine.domain_ingress_unconfigured");
            }
            foreach (var address in await network.AddressesAsync(cname, ct))
            {
                if (!Allowed(address, local))
                {
                    throw new DineFault(503, "dine.domain_ingress_unconfigured");
                }
                expected.Add(ManualDomainNetwork.Normalize(address));
            }
        }
        var actual = (await network.AddressesAsync(hostname, ct)).Select(ManualDomainNetwork.Normalize).Distinct().ToArray();
        bool routes = actual.Length is > 0 and <= 32 && actual.All(address => Allowed(address, local) && expected.Contains(address));
        bool platform = new DomainAddressPolicy(config, environment.IsDevelopment() || environment.IsEnvironment("Testing")).IsPlatformHostname(hostname);
        bool owned = platform || (await network.TxtAsync("_huzstudio-verification." + hostname, ct)).Contains(verification, StringComparer.Ordinal);
        bool tls = routes && owned && await network.HttpsAsync(hostname, actual, ct);
        var records = new JsonArray();
        if (!platform)
        {
            records.Add(new JsonObject { ["type"] = "TXT", ["name"] = "_huzstudio-verification." + hostname, ["value"] = verification });
        }
        if (cname.Length > 0)
        {
            records.Add(new JsonObject { ["type"] = "CNAME", ["name"] = hostname, ["value"] = cname });
        }
        else
        {
            foreach (var address in expected.OrderBy(a => a.ToString(), StringComparer.Ordinal))
            {
                records.Add(new JsonObject { ["type"] = "A" + (address.AddressFamily == AddressFamily.InterNetworkV6 ? "AAA" : ""), ["name"] = hostname, ["value"] = address.ToString() });
            }
        }
        return new()
        {
            ["hostname"] = hostname,
            ["ownershipVerified"] = owned,
            ["routingReady"] = routes,
            ["tlsReady"] = tls,
            ["records"] = records
        };
    }
    public static bool Allowed(IPAddress raw, bool local)
    {
        var address = ManualDomainNetwork.Normalize(raw);
        if (local)
        {
            return address.AddressFamily is AddressFamily.InterNetwork or AddressFamily.InterNetworkV6;
        }
        if (address.AddressFamily == AddressFamily.InterNetwork)
        {
            string[] blocked = ["0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16", "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24", "192.88.99.0/24", "192.168.0.0/16", "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/4", "240.0.0.0/4"];
            return !blocked.Any(prefix => IPNetwork.Parse(prefix).Contains(address));
        }
        if (address.AddressFamily == AddressFamily.InterNetworkV6)
        {
            return IPNetwork.Parse("2000::/3").Contains(address) && !new[] { "2001::/23", "2001:db8::/32", "2002::/16", "3fff::/20" }.Any(prefix => IPNetwork.Parse(prefix).Contains(address));
        }
        return false;
    }
}
