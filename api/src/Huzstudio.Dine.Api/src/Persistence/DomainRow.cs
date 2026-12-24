namespace Huzstudio.Dine;

public sealed class DomainRow
{
    public Guid OrganizationId
    {
        get; set;
    }
    public Guid RestaurantId
    {
        get; set;
    }
    public string Subdomain { get; set; } = "";
    public bool SubdomainActive
    {
        get; set;
    }
    public string? VerifiedPlatformUrl
    {
        get; set;
    }
    public string? CustomDomain
    {
        get; set;
    }
    public string DomainStatus { get; set; } = "pending";
    public string VerificationToken { get; set; } = Guid.NewGuid().ToString("N");
    public string PublishedBusiness { get; set; } = "{}";
    public Guid Version { get; set; } = Guid.NewGuid();
}
