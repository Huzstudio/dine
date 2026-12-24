namespace Huzstudio.Dine;

public sealed record DineManagementCursor(Guid After, string Actor, string Search, int Size, bool IssuesOnly, long ExpiresAt);
