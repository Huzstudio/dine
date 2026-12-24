using Microsoft.EntityFrameworkCore;

namespace Huzstudio.Dine;

public static class PlatformDomainActivation
{
    public static async Task ActivateAsync(MenuService menus, DineDbContext db, DomainIngressClient ingress, Guid organization, string expectedSubdomain, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var workspace = await menus.WorkspaceAsync(organization, ct, true);
        var row = await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == organization, ct) ?? throw JsonData.Missing();
        if (row.Subdomain != expectedSubdomain || JsonData.Text(JsonData.Object(row.PublishedBusiness), "company_name").Length == 0)
        {
            throw JsonData.Conflict();
        }
        var status = await ingress.InspectAsync(ingress.Addresses.PlatformHostname(row.Subdomain), workspace.Id, row.VerificationToken, false, ct);
        if (!DomainIngressClient.Ready(status))
        {
            throw new DineFault(409, "dine.domain_not_ready");
        }
        string target = ingress.Addresses.PlatformUrl(row.Subdomain);
        if (!row.SubdomainActive || row.VerifiedPlatformUrl != target)
        {
            row.SubdomainActive = true;
            row.VerifiedPlatformUrl = target;
            row.Version = Guid.NewGuid();
            await db.SaveChangesAsync(ct);
        }
        await transaction.CommitAsync(ct);
    }
}
