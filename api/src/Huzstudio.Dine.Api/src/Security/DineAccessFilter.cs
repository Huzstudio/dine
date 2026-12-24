using System.Security.Claims;
using OpenIddict.Abstractions;
namespace Huzstudio.Dine;

public sealed class DineAccessFilter(PlatformClient platform) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        string? subject = http.User.FindFirstValue(OpenIddictConstants.Claims.Subject);
        if (!Guid.TryParse(subject, out _) || !http.User.HasScope(DineOptions.Scope))
        {
            throw new DineFault(401, "authentication_required");
        }
        if (!Guid.TryParse(http.Request.RouteValues["organizationId"]?.ToString(), out var organization))
        {
            throw JsonData.Invalid();
        }
        bool write = http.Request.Method is not ("GET" or "HEAD");
        var access = await platform.AccessAsync(subject!, organization, write, http.RequestAborted);
        if (access["organizationId"]?.GetValue<string>() != organization.ToString() || access[write ? "canWrite" : "canRead"]?.GetValue<bool>() != true)
        {
            throw new DineFault(404, "resource_not_found");
        }
        return await next(context);
    }
}
