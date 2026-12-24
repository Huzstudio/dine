using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Huzstudio.Dine;

public sealed class PolarClient(HttpClient http, PolarOptions options)
{
    public async Task<JsonObject> SendAsync(HttpMethod method, string path, JsonObject? body, CancellationToken token, string? customerToken = null, bool catalogWrite = false)
    {
        options.RequireConfigured();
        if (!path.StartsWith("/v1/", StringComparison.Ordinal) || path.Contains('#') || path.Contains("..", StringComparison.Ordinal))
        {
            throw JsonData.Invalid();
        }
        using var request = new HttpRequestMessage(method, new Uri(options.ApiOrigin, path));
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", customerToken ?? options.AccessToken);
        request.Headers.Add("Polar-Version", "2026-10");
        request.Headers.UserAgent.ParseAdd("Huzstudio-Dine/1.0");
        request.Headers.Accept.ParseAdd("application/json");
        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }
        try
        {
            using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, token);
            if (response.StatusCode == HttpStatusCode.NotFound)
            {
                throw new DineFault(404, "dine.provider_resource_not_found");
            }
            if (response.StatusCode == HttpStatusCode.Forbidden && response.Content.Headers.ContentType?.MediaType == "application/json")
            {
                await response.Content.LoadIntoBufferAsync(8192, token);
                var problem = JsonNode.Parse(await response.Content.ReadAsStringAsync(token), documentOptions: new()
                {
                    MaxDepth = 8
                }) as JsonObject;
                if (problem?["error"] is JsonValue errorValue && errorValue.TryGetValue<string>(out string? errorCode) && errorCode == "insufficient_scope")
                {
                    throw new DineFault(503, "dine.billing_permission_missing");
                }
            }
            if (catalogWrite && response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.Conflict or HttpStatusCode.UnprocessableEntity or HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)
            {
                throw new DineFault(409, "dine.catalog_provider_rejected");
            }
            if (!response.IsSuccessStatusCode)
            {
                throw Unavailable();
            }
            await response.Content.LoadIntoBufferAsync(1024 * 1024, token);
            string text = await response.Content.ReadAsStringAsync(token);
            if (text.Length == 0)
            {
                return new();
            }
            if (response.Content.Headers.ContentType?.MediaType != "application/json")
            {
                throw Unavailable();
            }
            return JsonNode.Parse(text, documentOptions: new()
            {
                MaxDepth = 32
            }) as JsonObject ?? throw Unavailable();
        }
        catch (Exception error) when (error is HttpRequestException or JsonException or IOException || error is OperationCanceledException && !token.IsCancellationRequested)
        {
            throw Unavailable();
        }
    }
    public static string Id(string id) => Guid.TryParseExact(id, "D", out Guid parsed) && parsed != Guid.Empty ? parsed.ToString() : throw JsonData.Invalid();
    public Task<JsonObject> Subscription(string id, CancellationToken token) => SendAsync(HttpMethod.Get, "/v1/subscriptions/" + Id(id), null, token);
    public Task<JsonObject> Checkout(string id, CancellationToken token) => SendAsync(HttpMethod.Get, "/v1/checkouts/" + Id(id), null, token);
    public static DineFault Unavailable() => new(503, "dine.billing_unavailable");
}
