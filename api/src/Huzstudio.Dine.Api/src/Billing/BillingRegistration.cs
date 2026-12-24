using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography.X509Certificates;

namespace Huzstudio.Dine;

public static class BillingRegistration
{
    public static void AddDineBilling(this WebApplicationBuilder builder)
    {
        var options = PolarOptions.Load(builder.Configuration);
        builder.Services.AddSingleton(options);
        var protection = builder.Services.AddDataProtection().SetApplicationName("Huzstudio.Dine.Billing");
        if (options.AccessToken.Length > 0)
        {
            string? directory = builder.Configuration["Polar:ProtectionKeyDirectory"];
            if (OperatingSystem.IsWindows() || string.IsNullOrWhiteSpace(directory) || !Path.IsPathFullyQualified(directory))
            {
                throw new InvalidOperationException("Polar confirmation keys require a private absolute Unix directory.");
            }
            Directory.CreateDirectory(directory, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
            if (new DirectoryInfo(directory).LinkTarget is not null || (File.GetUnixFileMode(directory) & ~(UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute)) != 0)
            {
                throw new InvalidOperationException("Polar confirmation key directory must be private.");
            }
            protection.PersistKeysToFileSystem(new DirectoryInfo(directory));
            if (!builder.Environment.IsDevelopment())
            {
                string? path = builder.Configuration["Polar:ProtectionCertificatePath"];
                if (string.IsNullOrWhiteSpace(path) || !Path.IsPathFullyQualified(path) || !File.Exists(path) || new FileInfo(path).LinkTarget is not null || (File.GetUnixFileMode(path) & ~(UnixFileMode.UserRead | UnixFileMode.UserWrite)) != 0)
                {
                    throw new InvalidOperationException("Polar key protection certificate must be private.");
                }
                var certificate = X509CertificateLoader.LoadPkcs12FromFile(path, builder.Configuration["Polar:ProtectionCertificatePassword"]);
                if (!certificate.HasPrivateKey || certificate.NotBefore.ToUniversalTime() > DateTime.UtcNow || certificate.NotAfter.ToUniversalTime() <= DateTime.UtcNow)
                {
                    throw new InvalidOperationException("Polar key protection certificate must be valid.");
                }
                protection.ProtectKeysWithCertificate(certificate);
            }
        }
        builder.Services.AddHttpClient<PolarClient>(client => client.Timeout = TimeSpan.FromSeconds(8))
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false, UseCookies = false, ConnectTimeout = TimeSpan.FromSeconds(1), MaxConnectionsPerServer = 8 });
        builder.Services.AddHttpClient("PolarInvoice", client => client.Timeout = TimeSpan.FromSeconds(8))
            .ConfigurePrimaryHttpMessageHandler(PolarInvoiceTransport.Create);
        builder.Services.AddScoped<BillingService>();
        builder.Services.AddScoped<BillingAccessFilter>();
    }
}
