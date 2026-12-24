namespace Huzstudio.Dine;

public sealed class DineSupportNote
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrganizationId
    {
        get; set;
    }
    public string Actor { get; set; } = "";
    public string Text { get; set; } = "";
    public bool Resolved
    {
        get; set;
    }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public Guid Version { get; set; } = Guid.NewGuid();
}
