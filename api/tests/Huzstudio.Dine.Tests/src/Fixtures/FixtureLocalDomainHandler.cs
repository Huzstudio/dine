using System.Net;
namespace Huzstudio.Dine.Tests;

internal sealed class FixtureLocalDomainHandler : HttpMessageHandler
{
    internal bool Marker { get; set; } = true;
    internal HttpStatusCode Status { get; set; } = HttpStatusCode.NotFound;
    internal int Calls
    {
        get; private set;
    }
    internal string? Host
    {
        get; private set;
    }
    internal Uri? Destination
    {
        get; private set;
    }
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        Calls++;
        Host = request.Headers.Host;
        Destination = request.RequestUri;
        AssertHead(request.Method);
        var response = new HttpResponseMessage(Status);
        if (Marker)
        {
            response.Headers.Add("X-Huzstudio-Public-Site", "1");
        }
        return Task.FromResult(response);
    }
    private static void AssertHead(HttpMethod method)
    {
        if (method != HttpMethod.Head)
        {
            throw new InvalidOperationException("Local probes must be read-only HEAD requests.");
        }
    }
}
