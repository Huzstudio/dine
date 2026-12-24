namespace Huzstudio.Dine;

public sealed record MenuVisitInput(Guid Id, string Hostname, Guid MenuId, Guid Visitor, string UserAgent);
