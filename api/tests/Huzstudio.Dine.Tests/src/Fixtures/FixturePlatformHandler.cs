using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
namespace Huzstudio.Dine.Tests;

internal sealed class FixturePlatformHandler(Guid organization) : HttpMessageHandler
{
    internal bool CanWrite { get; set; } = true;
    internal bool Enabled { get; set; } = true;
    internal int Calls
    {
        get; private set;
    }
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        Calls++;
        if (!request.Headers.Contains("X-Dine-Service-Key"))
        {
            return new(HttpStatusCode.Unauthorized);
        }
        var body = request.Content is null ? new JsonObject() : await request.Content.ReadFromJsonAsync<JsonObject>(ct) ?? new();
        if (request.RequestUri!.AbsolutePath.EndsWith("/public-access", StringComparison.Ordinal))
        {
            return new(HttpStatusCode.OK)
            {
                Content = JsonContent.Create(new
                {
                    organizationId = organization,
                    enabled = Enabled
                })
            };
        }
        bool own = body["subject"]?.GetValue<string>() == FixtureAuthenticationHandler.Subject && body["organizationId"]?.GetValue<string>() == organization.ToString();
        bool write = body["write"]?.GetValue<bool>() == true;
        if (!own || write && !CanWrite || !Enabled)
        {
            return new(HttpStatusCode.NotFound)
            {
                Content = JsonContent.Create(new
                {
                })
            };
        }
        return new(HttpStatusCode.OK)
        {
            Content = JsonContent.Create(new
            {
                organizationId = organization,
                role = CanWrite ? "Owner" : "Member",
                canRead = true,
                canWrite = CanWrite
            })
        };
    }
}
