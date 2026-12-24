using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
namespace Huzstudio.Dine;

public sealed class PlatformClient(HttpClient http, DineOptions options)
{
    public async Task<JsonObject> SendAsync(HttpMethod method, string path, JsonObject? body, CancellationToken token)
    {
        using var request = new HttpRequestMessage(method, new Uri(options.Platform, path));
        request.Headers.Add("X-Dine-Service-Key", options.ServiceKey);
        request.Headers.Accept.ParseAdd("application/json");
        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }
        HttpResponseMessage response;
        try
        {
            response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, token);
        }
        catch (HttpRequestException) { throw new DineFault(503, "dine.platform_unavailable"); }
        catch (TaskCanceledException) when (!token.IsCancellationRequested) { throw new DineFault(503, "dine.platform_unavailable"); }
        using (response)
        {
            if (response.StatusCode is HttpStatusCode.Forbidden or HttpStatusCode.NotFound)
            {
                throw new DineFault(404, "resource_not_found");
            }
            if (response.StatusCode == HttpStatusCode.Conflict)
            {
                throw JsonData.Conflict();
            }
            if (response.StatusCode == HttpStatusCode.BadRequest)
            {
                throw JsonData.Invalid();
            }
            if (!response.IsSuccessStatusCode || response.Content.Headers.ContentLength > 64 * 1024)
            {
                throw new DineFault(503, "dine.platform_unavailable");
            }
            try
            {
                await response.Content.LoadIntoBufferAsync(64 * 1024, token);
                return JsonNode.Parse(await response.Content.ReadAsStringAsync(token)) as JsonObject ?? throw new DineFault(503, "dine.platform_unavailable");
            }
            catch (JsonException) { throw new DineFault(503, "dine.platform_unavailable"); }
            catch (HttpRequestException) { throw new DineFault(503, "dine.platform_unavailable"); }
        }
    }
    public Task<JsonObject> OrganizationsAsync(string subject, CancellationToken token) => SendAsync(HttpMethod.Get, "/internal/products/v1/dine/organizations?subject=" + Uri.EscapeDataString(subject), null, token);
    public Task<JsonObject> AccessAsync(string subject, Guid organization, bool write, CancellationToken token) => SendAsync(HttpMethod.Post, "/internal/products/v1/dine/access", new() { ["subject"] = subject, ["organizationId"] = organization.ToString(), ["write"] = write }, token);
}
