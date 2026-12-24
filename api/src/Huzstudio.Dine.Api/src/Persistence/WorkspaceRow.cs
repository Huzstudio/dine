namespace Huzstudio.Dine;

public sealed class WorkspaceRow
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrganizationId
    {
        get; set;
    }
    public string QrId { get; set; } = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(8)).ToLowerInvariant();
    public string Settings { get; set; } = "{}";
    public Guid Version { get; set; } = Guid.NewGuid();
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
