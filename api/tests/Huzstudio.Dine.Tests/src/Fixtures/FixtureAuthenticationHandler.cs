using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using OpenIddict.Abstractions;
namespace Huzstudio.Dine.Tests;

internal sealed class FixtureAuthenticationHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    internal const string SchemeName = "Dine.Test.Auth";
    internal const string Subject = "00000000-0000-4000-8000-000000000001";
    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        string value = Request.Headers.Authorization.ToString();
        if (value is not ("Bearer synthetic-dine" or "Bearer synthetic-account"))
        {
            return Task.FromResult(AuthenticateResult.NoResult());
        }
        var principal = new ClaimsPrincipal(new ClaimsIdentity([new Claim(OpenIddictConstants.Claims.Subject, Subject)], SchemeName));
        principal.SetScopes(value == "Bearer synthetic-dine" ? DineOptions.Scope : "huzstudio.account");
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName)));
    }
    protected override Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        Response.StatusCode = 401;
        Response.Headers.WWWAuthenticate = "Bearer";
        return Task.CompletedTask;
    }
}
