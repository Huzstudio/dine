namespace Huzstudio.Dine.Tests;

internal sealed class BillingHttpClientFactory(BillingHttpHandler handler) : IHttpClientFactory
{
    public HttpClient CreateClient(string name) => new(handler, false);
}
