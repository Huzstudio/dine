using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
namespace Huzstudio.Dine.Tests;

internal sealed class DineHttpFixture : IAsyncDisposable
{
    internal WebApplication Application
    {
        get;
    }
    internal HttpClient Client
    {
        get;
    }
    internal FixturePlatformHandler Platform
    {
        get;
    }
    private DineHttpFixture(WebApplication app, HttpClient client, FixturePlatformHandler platform)
    {
        Application = app;
        Client = client;
        Platform = platform;
    }
    internal static async Task<DineHttpFixture> StartAsync(Guid organization, string? managementKey = null, Action<IServiceCollection>? configure = null)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Testing" });
        builder.WebHost.UseTestServer();
        builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["ApiProtection:AllowedHosts:0"] = "localhost", ["ApiProtection:RequireHttps"] = "false", ["ApiProtection:RequestsPerMinute"] = "1000", ["Turnstile:Enabled"] = "true", ["Turnstile:SiteKey"] = "synthetic-site-key", ["Turnstile:SecretKey"] = "synthetic-secret-key", ["Turnstile:AllowedHostnames:0"] = "localhost" });
        if (managementKey is not null)
        {
            builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["Management:DineSigningKey"] = managementKey });
        }
        var options = new DineOptions(Environment.GetEnvironmentVariable("DINE_TEST_CONNECTION")!, new("https://identity.example.invalid/"), new string('i', 40), new("https://platform.example.invalid/"), new string('s', 40), "https://dine.example.invalid");
        DineApplication.ConfigureServices(builder, options);
        var platform = new FixturePlatformHandler(organization);
        builder.Services.AddSingleton(new PlatformClient(new HttpClient(platform), options));
        builder.Services.AddAuthentication(auth => { auth.DefaultAuthenticateScheme = FixtureAuthenticationHandler.SchemeName; auth.DefaultChallengeScheme = FixtureAuthenticationHandler.SchemeName; auth.DefaultForbidScheme = FixtureAuthenticationHandler.SchemeName; }).AddScheme<AuthenticationSchemeOptions, FixtureAuthenticationHandler>(FixtureAuthenticationHandler.SchemeName, _ => { });
        configure?.Invoke(builder.Services);
        var app = DineApplication.Build(builder);
        await app.StartAsync();
        var client = app.GetTestClient();
        client.DefaultRequestHeaders.Authorization = new("Bearer", "synthetic-dine");
        return new(app, client, platform);
    }
    public async ValueTask DisposeAsync()
    {
        Client.Dispose();
        await Application.DisposeAsync();
    }
}
