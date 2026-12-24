using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

internal sealed class BillingHttpHandler : HttpMessageHandler
{
    internal List<BillingCapturedRequest> Requests { get; } = [];
    internal Queue<Func<BillingCapturedRequest, HttpResponseMessage>> Replies { get; } = new();
    internal void Json(JsonObject value, HttpStatusCode status = HttpStatusCode.OK) => Replies.Enqueue(_ => Reply(value, status));
    internal static HttpResponseMessage Reply(JsonObject value, HttpStatusCode status = HttpStatusCode.OK) => new(status) { Content = new StringContent(value.ToJsonString(), Encoding.UTF8, "application/json") };
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var captured = new BillingCapturedRequest(request.Method.Method, request.RequestUri!, request.Headers.Authorization?.ToString(),
            request.Headers.TryGetValues("Polar-Version", out var versions) ? versions.Single() : null,
            request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellationToken));
        Requests.Add(captured);
        if (Replies.Count == 0)
        {
            throw new AssertFailedException("Unexpected provider request; tests never access the network.");
        }
        return Replies.Dequeue()(captured);
    }
}
