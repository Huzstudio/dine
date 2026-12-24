using System.Net;
using System.Net.Sockets;
using DnsClient;
namespace Huzstudio.Dine;

public sealed class ManualDomainNetwork : IManualDomainNetwork
{
    private readonly LookupClient dns = new(new LookupClientOptions { UseCache = false, Timeout = TimeSpan.FromSeconds(1), Retries = 0, EnableAuditTrail = false });
    public async Task<IPAddress[]> AddressesAsync(string hostname, CancellationToken ct)
    {
        try
        {
            var a = dns.QueryAsync(hostname, QueryType.A, cancellationToken: ct);
            var aaaa = dns.QueryAsync(hostname, QueryType.AAAA, cancellationToken: ct);
            await Task.WhenAll(a, aaaa);
            return a.Result.Answers.ARecords().Select(r => r.Address).Concat(aaaa.Result.Answers.AaaaRecords().Select(r => r.Address)).Select(Normalize).Distinct().Take(33).ToArray();
        }
        catch (DnsResponseException) { return []; }
        catch (TimeoutException) { return []; }
    }
    public async Task<string[]> TxtAsync(string hostname, CancellationToken ct)
    {
        try
        {
            var result = await dns.QueryAsync(hostname, QueryType.TXT, cancellationToken: ct);
            return result.Answers.TxtRecords().Select(r => string.Concat(r.Text)).Take(33).ToArray();
        }
        catch (DnsResponseException) { return []; }
        catch (TimeoutException) { return []; }
    }
    public async Task<bool> HttpsAsync(string hostname, IPAddress[] checkedAddresses, CancellationToken ct)
    {
        if (checkedAddresses.Length is < 1 or > 32)
        {
            return false;
        }
        using var handler = new SocketsHttpHandler { UseProxy = false, AllowAutoRedirect = false, UseCookies = false, ConnectTimeout = TimeSpan.FromSeconds(1), MaxConnectionsPerServer = 1 };
        handler.ConnectCallback = async (context, token) =>
        {
            if (context.DnsEndPoint.Host != hostname || context.DnsEndPoint.Port != 443)
            {
                throw new HttpRequestException("Unexpected verification target.");
            }
            foreach (var address in checkedAddresses)
            {
                var socket = new Socket(address.AddressFamily, SocketType.Stream, ProtocolType.Tcp);
                try
                {
                    await socket.ConnectAsync(new IPEndPoint(address, 443), token);
                    return new NetworkStream(socket, ownsSocket: true);
                }
                catch (SocketException) { socket.Dispose(); }
                catch { socket.Dispose(); throw; }
            }
            throw new HttpRequestException("Verification target unavailable.");
        };
        using var http = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(3) };
        using var request = new HttpRequestMessage(HttpMethod.Head, new Uri("https://" + hostname + "/"));
        try
        {
            using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            return response.StatusCode is HttpStatusCode.OK or HttpStatusCode.NotFound && response.Headers.TryGetValues("X-Huzstudio-Public-Site", out var values) && values.SequenceEqual(["1"]);
        }
        catch (HttpRequestException) { return false; }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested) { return false; }
    }
    internal static IPAddress Normalize(IPAddress value) => value.IsIPv4MappedToIPv6 ? value.MapToIPv4() : value;
}
