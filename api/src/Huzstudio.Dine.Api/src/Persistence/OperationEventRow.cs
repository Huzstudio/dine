namespace Huzstudio.Dine;

public sealed class OperationEventRow
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrganizationId
    {
        get; set;
    }
    public string Operation { get; set; } = "";
    public string Code { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
