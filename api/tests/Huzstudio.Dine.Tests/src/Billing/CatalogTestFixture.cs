using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine.Tests;

internal sealed class CatalogTestFixture : IAsyncDisposable
{
    internal DineDatabaseFixture Database { get; } = new();
    internal BillingHttpHandler Handler { get; } = new();
    internal string Actor { get; } = Guid.NewGuid().ToString();
    internal CatalogAdminService Service
    {
        get;
    }
    internal CatalogTestFixture() => Service = new(Database.Database, new PolarClient(new HttpClient(Handler, false), BillingTestData.Options), BillingTestData.Options, new EphemeralDataProtectionProvider());
    internal void Products()
    {
        Handler.Json(BillingTestData.Product("monthly"));
        Handler.Json(BillingTestData.Product("annual"));
    }
    internal static CatalogDraft Draft => new("discount-create", Name: "Test campaign", Type: "percentage", BasisPoints: 2500, Duration: "once", Code: "TEST-25", Periods: ["monthly", "annual"], MaxRedemptions: 10, MaxRedemptionsPerCustomer: 1);
    internal async Task<BillingAdminRequest> Preview(CatalogDraft? draft = null)
    {
        var value = JsonSerializer.SerializeToNode(await Service.Preview(Actor, draft ?? Draft, CancellationToken.None), new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
        return new(Guid.NewGuid(), (draft ?? Draft).Action, value["token"]!.GetValue<string>(), "Synthetic test reason");
    }
    internal static JsonObject Created(BillingCapturedRequest request)
    {
        var value = JsonNode.Parse(request.Body)!.AsObject();
        value["id"] = Guid.NewGuid().ToString();
        value["redemptions_count"] = 0;
        return value;
    }
    public async ValueTask DisposeAsync()
    {
        await Database.Database.CatalogCommands.Where(x => x.Actor == Actor).ExecuteDeleteAsync();
        await Database.DisposeAsync();
        Handler.Dispose();
    }
}
