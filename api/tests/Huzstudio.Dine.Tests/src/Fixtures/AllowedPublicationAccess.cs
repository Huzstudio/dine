namespace Huzstudio.Dine.Tests;

internal sealed class AllowedPublicationAccess : IProductPublicationAccess
{
    public Task<bool> EnabledAsync(Guid organization, CancellationToken ct) => Task.FromResult(true);
}
