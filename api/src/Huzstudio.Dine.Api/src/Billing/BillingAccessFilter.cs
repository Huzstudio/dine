using System.Security.Claims;
using OpenIddict.Abstractions;

namespace Huzstudio.Dine;

public sealed class BillingAccessFilter(PlatformClient platform) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        string? subject = http.User.FindFirstValue(OpenIddictConstants.Claims.Subject);
        if (!Guid.TryParse(subject, out _) || !http.User.HasScope(DineOptions.Scope))
        {
            throw new DineFault(401, "authentication_required");
        }
        if (!Guid.TryParse(http.Request.RouteValues["organizationId"]?.ToString(), out Guid organization))
        {
            throw JsonData.Invalid();
        }
        var access = await platform.AccessAsync(subject!, organization, true, http.RequestAborted);
        if (access["organizationId"]?.GetValue<string>() != organization.ToString() || access["canWrite"]?.GetValue<bool>() != true)
        {
            throw JsonData.Missing();
        }
        return await next(context);
    }
}
