using System.Text.Json.Nodes;

namespace Huzstudio.Dine;

/// <summary>Provider nullable strings are distinct from strict writable Dine form fields.</summary>
public static class PolarData
{
    public static string Text(JsonObject data, string key, string fallback = "") => data[key] is null ? fallback : JsonData.Text(data, key, fallback);
}
