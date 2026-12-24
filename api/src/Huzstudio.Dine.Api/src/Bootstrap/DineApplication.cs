using System.Diagnostics;
using System.Text.Json;
using Huzstudio.AspNetCore;
using Huzstudio.Observability;
using Microsoft.EntityFrameworkCore;
using OpenIddict.Abstractions;
using OpenIddict.Validation.AspNetCore;
namespace Huzstudio.Dine;

public static class DineApplication
{
    public static async Task<int> RunAsync(string[] args)
    {
        if (args is ["--verify-media"])
        {
            var verificationBuilder = WebApplication.CreateBuilder([]);
            using var verificationDeadline = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            await DineMediaVerification.VerifyAsync(verificationBuilder.Configuration, verificationDeadline.Token);
            return 0;
        }
        bool migration = args is ["--migrate"];
        bool platformActivation = args is ["--activate-platform-host", _, _];
        var builder = WebApplication.CreateBuilder(migration || platformActivation ? [] : args);
        var options = DineOptions.Load(builder.Configuration, builder.Environment.IsDevelopment(), migration);
        if (migration)
        {
            builder.Services.AddDbContext<DineDbContext>(db => db.UseNpgsql(options.ConnectionString));
            builder.Logging.ClearProviders();
            await using var migrationApp = builder.Build();
            await using var scope = migrationApp.Services.CreateAsyncScope();
            using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            await scope.ServiceProvider.GetRequiredService<DineDbContext>().Database.MigrateAsync(deadline.Token);
            Console.WriteLine("Dine migrations applied.");
            return 0;
        }
        ConfigureServices(builder, options);
        await using var app = Build(builder);
        if (platformActivation)
        {
            if (!Guid.TryParse(args[1], out var organization))
            {
                throw new InvalidOperationException("An exact organization UUID is required.");
            }
            await using var scope = app.Services.CreateAsyncScope();
            using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(30));
            await PlatformDomainActivation.ActivateAsync(scope.ServiceProvider.GetRequiredService<MenuService>(),
                scope.ServiceProvider.GetRequiredService<DineDbContext>(), scope.ServiceProvider.GetRequiredService<DomainIngressClient>(),
                organization, args[2], deadline.Token);
            Console.WriteLine("Platform hostname verified and activated; published business, custom domain and QR preserved.");
            return 0;
        }
        await app.RunAsync();
        return 0;
    }
    public static void ConfigureServices(WebApplicationBuilder builder, DineOptions options)
    {
        builder.AddMenuVisits();
        builder.Services.AddSingleton(options);
        builder.Services.AddSingleton(new DineManagementAccess(builder.Configuration));
        builder.Services.AddSingleton(new DomainAddressPolicy(builder.Configuration, builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing")));
        builder.Services.AddDbContext<DineDbContext>(db => db.UseNpgsql(options.ConnectionString));
        builder.Logging.ClearProviders();
        builder.Logging.AddJsonConsole();
        builder.Logging.AddFilter("Microsoft.EntityFrameworkCore", LogLevel.None);
        builder.Logging.AddFilter("Npgsql", LogLevel.None);
        builder.Logging.AddFilter("OpenIddict", LogLevel.None);
        builder.Logging.AddFilter("System.Net.Http.HttpClient", LogLevel.None);
        builder.Logging.AddFilter("Microsoft.AspNetCore.Hosting.Diagnostics", LogLevel.None);
        builder.Services.AddHuzstudioTurnstile(builder.Configuration, builder.Environment);
        builder.Services.AddHuzstudioApi();
        var protection = builder.Configuration.GetSection("ApiProtection").Get<ApiProtectionOptions>() ?? throw new InvalidOperationException("API host protection is required.");
        builder.AddHuzstudioApiProtection(protection);
        builder.AddHuzstudioObservability("huzstudio-dine", "0.1.0", "dine.request");
        builder.Services.AddAuthentication(OpenIddictValidationAspNetCoreDefaults.AuthenticationScheme);
        builder.Services.AddAuthorization(policy => policy.AddPolicy("Dine", p => p.RequireAuthenticatedUser().RequireAssertion(context => context.User.HasScope(DineOptions.Scope))));
        builder.Services.AddOpenIddict().AddValidation(validation => { validation.SetIssuer(options.Issuer); validation.AddAudiences(DineOptions.Audience); validation.UseIntrospection().SetClientId(DineOptions.Audience).SetClientSecret(options.IntrospectionSecret); validation.UseSystemNetHttp().ConfigureHttpClient(client => client.Timeout = TimeSpan.FromSeconds(10)).ConfigureHttpClientHandler(handler => handler.MaxConnectionsPerServer = 64); validation.UseAspNetCore(); });
        builder.Services.AddHttpClient<PlatformClient>(client => client.Timeout = TimeSpan.FromSeconds(3)).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false, UseCookies = false, ConnectTimeout = TimeSpan.FromSeconds(1), MaxConnectionsPerServer = 16 });
        builder.Services.AddSingleton<IManualDomainNetwork, ManualDomainNetwork>();
        builder.Services.AddScoped<ManualDomainVerifier>();
        builder.Services.AddHttpClient<DomainIngressClient>(client => client.Timeout = TimeSpan.FromSeconds(5)).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false, UseCookies = false, UseProxy = false, ConnectTimeout = TimeSpan.FromSeconds(1), MaxConnectionsPerServer = 8 });
        builder.AddDineBilling();
        builder.Services.AddScoped<BillingAdminService>();
        builder.Services.AddScoped<CatalogAdminService>();
        builder.Services.AddScoped<DineAccessFilter>();
        builder.Services.AddScoped<MenuService>();
        builder.Services.AddScoped<WorkspaceService>();
        builder.Services.AddScoped<PublicService>();
        builder.Services.AddScoped<IProductPublicationAccess, CurrentProductPublicationAccess>();
        builder.Services.AddScoped<MediaService>();
        builder.Services.AddOpenApi();
        builder.Services.ConfigureHttpJsonOptions(json => { json.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase; json.SerializerOptions.MaxDepth = 32; });
    }
    public static WebApplication Build(WebApplicationBuilder builder)
    {
        var app = builder.Build();
        app.UseHuzstudioApi();
        app.UseHuzstudioApiProtection();
        app.Use(async (context, next) =>
        {
            try
            {
                await next(context);
            }
            catch (DineFault fault) when (!context.Response.HasStarted)
            {
                context.Response.StatusCode = fault.Status;
                if (fault.Status == 401)
                {
                    context.Response.Headers.WWWAuthenticate = "Bearer";
                }
                var accepted = context.Request.GetTypedHeaders().Accept;
                bool json = accepted is null || accepted.Count == 0 || accepted.Any(value => (value.Quality ?? 1) > 0 && new[] { "application/json", "application/problem+json", "application/*", "*/*" }.Contains(value.MediaType.Value, StringComparer.OrdinalIgnoreCase));
                if (json && !HttpMethods.IsHead(context.Request.Method))
                {
                    await context.Response.WriteAsJsonAsync(new
                    {
                        type = "urn:huzstudio:problem:" + fault.Code.Replace('_', '-').Replace('.', '-'),
                        title = fault.Status == 400 ? "Request validation failed." : fault.Status == 404 ? "Resource not found." : "Dine operation could not be completed.",
                        status = fault.Status,
                        code = fault.Code,
                        traceId = Activity.Current?.TraceId.ToString()
                    }, options: (JsonSerializerOptions?)null, contentType: "application/problem+json", cancellationToken: context.RequestAborted);
                }
            }
        });
        app.UseRouting();
        app.UseMiddleware<DineRequestTelemetry>();
        app.UseHuzstudioApiLimits();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapMenuVisits();
        app.MapDine();
        app.MapDineManagement();
        app.MapDineSupport();
        app.MapDineBilling();
        app.MapBillingAdministration();
        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();
        }
        app.MapGet("/health/live", () => HuzstudioApiResults.Json(new { status = "healthy" }));
        app.MapGet("/health/ready", async (DineDbContext db, CancellationToken ct) => await db.Database.CanConnectAsync(ct) ? HuzstudioApiResults.Json(new { status = "healthy" }) : Results.StatusCode(503));
        return app;
    }
}
