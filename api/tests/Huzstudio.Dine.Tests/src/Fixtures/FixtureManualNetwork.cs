using System.Net;
namespace Huzstudio.Dine.Tests;

internal sealed class FixtureManualNetwork : IManualDomainNetwork
{
    internal IPAddress[] Addresses { get; set; } = [IPAddress.Parse("93.184.216.34")];
    internal string[] Txt { get; set; } = ["synthetic-verification"];
    internal bool Tls { get; set; } = true;
    internal int ProbeCalls
    {
        get; private set;
    }
    internal IPAddress[] ProbedAddresses { get; private set; } = [];
    public Task<IPAddress[]> AddressesAsync(string hostname, CancellationToken ct) => Task.FromResult(Addresses);
    public Task<string[]> TxtAsync(string hostname, CancellationToken ct) => Task.FromResult(Txt);
    public Task<bool> HttpsAsync(string hostname, IPAddress[] checkedAddresses, CancellationToken ct)
    {
        ProbeCalls++;
        ProbedAddresses = checkedAddresses;
        return Task.FromResult(Tls);
    }
}
