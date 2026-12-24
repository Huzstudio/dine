using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
namespace Huzstudio.Dine;

public sealed class DomainIngressClient(HttpClient http, IConfiguration config, IHostEnvironment environment, ManualDomainVerifier? manual = null)
{
    public DomainAddressPolicy Addresses { get; } = new(config, environment.IsDevelopment() || environment.IsEnvironment("Testing"));
    public bool Configured => Addresses.IsLocal || (string.Equals(config["DomainIngress:Mode"], "Manual", StringComparison.OrdinalIgnoreCase) ? manual?.Configured == true : !string.IsNullOrWhiteSpace(config["DomainIngress:Origin"]) && (config["DomainIngress:ServiceKey"]?.Length ?? 0) >= 32);
    public async Task<JsonObject> InspectAsync(string hostname, Guid restaurant, string verification, bool prepare, CancellationToken ct)
    {
        if (!Configured)
        {
            throw new DineFault(503, "dine.domain_ingress_unconfigured");
        }
        if (Addresses.IsLocal)
        {
            return await InspectLocalAsync(hostname, ct);
        }
        if (string.Equals(config["DomainIngress:Mode"], "Manual", StringComparison.OrdinalIgnoreCase))
        {
            return await manual!.InspectAsync(hostname, verification, ct);
        }
        var origin = DineOptions.Origin(config["DomainIngress:Origin"], environment.IsDevelopment() || environment.IsEnvironment("Testing"));
        using var request = new HttpRequestMessage(HttpMethod.Post, new Uri(origin, prepare ? "/v1/domains/reservations" : "/v1/domains/status"));
        request.Headers.Add("X-Ingress-Service-Key", config["DomainIngress:ServiceKey"]);
        request.Content = JsonContent.Create(new
        {
            hostname,
            restaurantId = restaurant,
            verificationToken = verification
        });
        HttpResponseMessage response;
        try
        {
            response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        }
        catch (HttpRequestException) { throw new DineFault(503, "dine.domain_ingress_unavailable"); }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested) { throw new DineFault(503, "dine.domain_ingress_unavailable"); }
        using (response)
        {
            if (!response.IsSuccessStatusCode || response.Content.Headers.ContentLength > 64 * 1024)
            {
                throw new DineFault(503, "dine.domain_ingress_unavailable");
            }
            try
            {
                await response.Content.LoadIntoBufferAsync(64 * 1024, ct);
                var result = JsonNode.Parse(await response.Content.ReadAsStringAsync(ct)) as JsonObject ?? throw new DineFault(503, "dine.domain_ingress_unavailable");
                if (result["hostname"]?.GetValue<string>() != hostname || result["ownershipVerified"]?.GetValueKind() is not (JsonValueKind.True or JsonValueKind.False) || result["routingReady"]?.GetValueKind() is not (JsonValueKind.True or JsonValueKind.False) || result["tlsReady"]?.GetValueKind() is not (JsonValueKind.True or JsonValueKind.False))
                {
                    throw new DineFault(503, "dine.domain_ingress_unavailable");
                }
                var records = result["records"] as JsonArray ?? new();
                if (records.Count > 10)
                {
                    throw new DineFault(503, "dine.domain_ingress_unavailable");
                }
                foreach (var node in records)
                {
                    var record = JsonData.Obj(node);
                    if (JsonData.Text(record, "type") is not ("A" or "AAAA" or "CNAME" or "TXT") || JsonData.Text(record, "name").Length > 253 || JsonData.Text(record, "value").Length > 1024)
                    {
                        throw new DineFault(503, "dine.domain_ingress_unavailable");
                    }
                }
                result.Remove("localReady");
                return result;
            }
            catch (JsonException) { throw new DineFault(503, "dine.domain_ingress_unavailable"); }
        }
    }
    private async Task<JsonObject> InspectLocalAsync(string hostname, CancellationToken ct)
    {
        if (!Addresses.IsPlatformHostname(hostname))
        {
            throw new DineFault(400, "dine.local_domain_unsupported");
        }
        using var request = new HttpRequestMessage(HttpMethod.Head, $"http://127.0.0.1:{Addresses.LocalPort}/");
        request.Headers.Host = $"{hostname}:{Addresses.LocalPort}";
        bool ready;
        try
        {
            using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            ready = response.StatusCode is System.Net.HttpStatusCode.OK or System.Net.HttpStatusCode.NotFound && response.Headers.TryGetValues("X-Huzstudio-Public-Site", out var values) && values.SequenceEqual(["1"]);
        }
        catch (HttpRequestException) { throw new DineFault(503, "dine.domain_ingress_unavailable"); }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested) { throw new DineFault(503, "dine.domain_ingress_unavailable"); }
        return new()
        {
            ["hostname"] = hostname,
            ["ownershipVerified"] = true,
            ["routingReady"] = ready,
            ["tlsReady"] = false,
            ["localReady"] = ready,
            ["verificationMode"] = "local",
            ["records"] = new JsonArray()
        };
    }
    public static bool Ready(JsonObject status) => JsonData.Bool(status, "localReady") || status["ownershipVerified"]?.GetValue<bool>() == true && status["routingReady"]?.GetValue<bool>() == true && status["tlsReady"]?.GetValue<bool>() == true;
    public static JsonObject Setup(JsonObject status) => new() { ["domain"] = JsonData.Text(status, "hostname"), ["records"] = JsonData.Clone(status["records"]) ?? new JsonArray(), ["active"] = Ready(status), ["cloudflare"] = false };
}
