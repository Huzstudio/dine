namespace Huzstudio.Dine;

public sealed record MenuVisitCursor(string Actor, string Filter, int Size, string Kind, DateTimeOffset Expires, DateTimeOffset At, Guid Id);
