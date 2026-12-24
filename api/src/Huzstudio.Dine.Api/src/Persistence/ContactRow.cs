namespace Huzstudio.Dine;

public sealed class ContactRow
{
    public Guid Id
    {
        get; set;
    }
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string Business { get; set; } = "";
    public string Topic { get; set; } = "";
    public string Message { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
