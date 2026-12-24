using System.Text.Json.Nodes;
namespace Huzstudio.Dine;

public sealed record CatalogQuote(string Actor, string Action, string? TargetId, string? Period,
    JsonObject Payload, string SourceHash, string Configuration, DateTimeOffset ExpiresAt);
