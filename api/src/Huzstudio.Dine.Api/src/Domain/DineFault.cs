namespace Huzstudio.Dine;

public sealed class DineFault(int status, string code) : Exception("Dine operation rejected.")
{
    public int Status { get; } = status;
    public string Code { get; } = code;
}
