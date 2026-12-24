using System.Diagnostics;
using Huzstudio.Observability;
namespace Huzstudio.Dine;

public sealed class DineRequestTelemetry(RequestDelegate next, ILogger<DineRequestTelemetry> logger)
{
    public async Task InvokeAsync(HttpContext context, OperationTelemetry telemetry)
    {
        if (context.Request.Path == "/health/live" || context.Request.Path == "/health/ready")
        {
            await next(context);
            return;
        }
        using var operation = telemetry.Start("dine.request");
        try
        {
            await next(context);
            if (context.Response.StatusCode >= 500)
            {
                logger.LogError(
                    "Dine request returned {StatusCode}; endpoint {Endpoint}; authenticated {Authenticated}; trace {TraceId}",
                    context.Response.StatusCode,
                    context.GetEndpoint()?.DisplayName ?? "unmatched",
                    context.User.Identity?.IsAuthenticated ?? false,
                    Activity.Current?.TraceId.ToString());
                operation.Fail();
            }
            else
            {
                operation.Complete();
            }
        }
        catch
        {
            operation.Fail();
            throw;
        }
    }
}
