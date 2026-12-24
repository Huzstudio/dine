namespace Huzstudio.Dine;

public sealed record PolarOptions(string Environment, string AccessToken, string WebhookSecret, string MonthlyProductId, string AnnualProductId, bool LiveCheckoutEnabled)
{
    public static PolarOptions Load(IConfiguration config)
    {
        string environment = config["Polar:Environment"] ?? "";
        string access = config["Polar:AccessToken"] ?? "";
        if ((environment.Length > 0 || access.Length > 0) && (environment is not ("sandbox" or "production") || string.IsNullOrWhiteSpace(access)))
        {
            throw new InvalidOperationException("Polar requires an explicit environment and access token.");
        }
        return new(environment, access, config["Polar:WebhookSecret"] ?? "", config["Polar:MonthlyProductId"] ?? "", config["Polar:AnnualProductId"] ?? "", config["Polar:LiveCheckoutEnabled"] == "true");
    }
    public Uri ApiOrigin => Environment switch { "sandbox" => new("https://sandbox-api.polar.sh/"), "production" => new("https://api.polar.sh/"), _ => throw Unconfigured() };
    public string PortalOrigin => Environment == "sandbox" ? "https://sandbox.polar.sh" : "https://polar.sh";
    public void RequireConfigured()
    {
        if (string.IsNullOrWhiteSpace(AccessToken))
        {
            throw Unconfigured();
        }
        _ = ApiOrigin;
    }
    public void RequireSales()
    {
        RequireConfigured();
        if (Environment == "production" && !LiveCheckoutEnabled)
        {
            throw new DineFault(503, "dine.live_checkout_disabled");
        }
    }
    public string Product(string period) => Guid.TryParseExact(period switch { "monthly" => MonthlyProductId, "annual" => AnnualProductId, _ => throw JsonData.Invalid() }, "D", out Guid id) && id != Guid.Empty ? id.ToString() : throw Unconfigured();
    public bool IsProduct(string id) => id == Product("monthly") || id == Product("annual");
    public static DineFault Unconfigured() => new(503, "dine.billing_unconfigured");
}
