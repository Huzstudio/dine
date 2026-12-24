namespace Huzstudio.Dine;

public interface IProductPublicationAccess
{
    Task<bool> EnabledAsync(Guid organization, CancellationToken ct);
}
