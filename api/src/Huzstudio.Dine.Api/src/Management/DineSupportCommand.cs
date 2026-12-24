namespace Huzstudio.Dine;

public sealed class DineSupportCommand
{
    public Guid Id
    {
        get; set;
    }
    public Guid OrganizationId
    {
        get; set;
    }
    public string Actor { get; set; } = "";
    public string Operation { get; set; } = "";
    public string Fingerprint { get; set; } = "";
    public string Reason { get; set; } = "";
    public string Status { get; set; } = "pending";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public int? HttpStatus
    {
        get; set;
    }
}
