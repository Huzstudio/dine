namespace Huzstudio.Dine;

public sealed class MenuVisitRetention(IServiceScopeFactory scopes, ILogger<MenuVisitRetention> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                // At most 100,000 rows per pass, with each deletion limited to 5,000 rows.
                for (int batch = 0; batch < 20; batch++)
                {
                    await using var scope = scopes.CreateAsyncScope();
                    using var deadline = CancellationTokenSource.CreateLinkedTokenSource(stoppingToken);
                    deadline.CancelAfter(TimeSpan.FromSeconds(10));
                    int count = await MenuVisitService.PruneAsync(scope.ServiceProvider.GetRequiredService<DineDbContext>(), DateTimeOffset.UtcNow, deadline.Token);
                    if (count < 5000)
                    {
                        break;
                    }
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception error) when (error is not OutOfMemoryException) { logger.LogWarning("Menu visit retention failed ({FailureType})", error.GetType().Name); }
            await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
        }
    }
}
