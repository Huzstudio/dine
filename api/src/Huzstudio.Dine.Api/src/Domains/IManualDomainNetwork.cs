using System.Net;
namespace Huzstudio.Dine;

public interface IManualDomainNetwork
{
    Task<IPAddress[]> AddressesAsync(string hostname, CancellationToken ct);
    Task<string[]> TxtAsync(string hostname, CancellationToken ct);
    Task<bool> HttpsAsync(string hostname, IPAddress[] checkedAddresses, CancellationToken ct);
}
