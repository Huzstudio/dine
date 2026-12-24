using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
namespace Huzstudio.Dine.Tests;

internal sealed class FixtureIngressHandler : HttpMessageHandler
{
    internal bool Ready { get; set; } = true;
    internal string? WrongHostname
    {
        get; set;
    }
    internal HttpStatusCode Status { get; set; } = HttpStatusCode.OK;
    internal int Calls
    {
        get; private set;
    }
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        Calls++;
        var data = await request.Content!.ReadFromJsonAsync<JsonObject>(ct);
        return new(Status)
        {
            Content = JsonContent.Create(new
            {
                hostname = WrongHostname ?? data!["hostname"]!.GetValue<string>(),
                ownershipVerified = Ready,
                tlsReady = Ready,
                routingReady = Ready,
                records = Array.Empty<object>()
            })
        };
    }
}
