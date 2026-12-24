namespace Huzstudio.Dine;

public sealed class CurrentProductPublicationAccess(PlatformClient platform) : IProductPublicationAccess
{
    public async Task<bool> EnabledAsync(Guid organization, CancellationToken ct)
    {
        var value = await platform.SendAsync(HttpMethod.Post, "/internal/products/v1/dine/public-access", new()
        {
            ["organizationId"] = organization.ToString()
        }, ct);
        return value["organizationId"]?.GetValue<string>() == organization.ToString() && value["enabled"]?.GetValue<bool>() == true;
    }
}
