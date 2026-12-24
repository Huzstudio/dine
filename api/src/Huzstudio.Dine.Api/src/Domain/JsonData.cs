using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
namespace Huzstudio.Dine;

public static class JsonData
{
    public static readonly JsonSerializerOptions Options = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
    public static readonly JsonSerializerOptions Utf8Options = new() { Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping };
    public static JsonObject Object(string json) => JsonNode.Parse(json) as JsonObject ?? throw Invalid();
    public static JsonObject Obj(JsonNode? node) => node as JsonObject ?? throw Invalid();
    public static JsonArray Array(JsonNode? node) => node as JsonArray ?? throw Invalid();
    public static string Text(JsonObject obj, string key, string fallback = "") => !obj.ContainsKey(key) ? fallback : obj[key] is null ? throw Invalid() : obj[key]!.GetValueKind() == JsonValueKind.String ? obj[key]!.GetValue<string>() : throw Invalid();
    public static bool Bool(JsonObject obj, string key, bool fallback = false) => !obj.ContainsKey(key) ? fallback : obj[key] is null ? throw Invalid() : obj[key]!.GetValueKind() is JsonValueKind.True or JsonValueKind.False ? obj[key]!.GetValue<bool>() : throw Invalid();
    public static int Int(JsonObject obj, string key, int fallback = 0) => !obj.ContainsKey(key) ? fallback : obj[key] is null ? throw Invalid() : obj[key] is JsonValue value && value.TryGetValue<int>(out int number) ? number : throw Invalid();
    public static string Name(JsonObject data, string field = "name", int max = 160)
    {
        string text = Text(data, field).Trim();
        if (text.Length < 1 || text.Length > max)
        {
            throw Invalid();
        }
        return text;
    }
    public static string Limited(JsonObject data, string field, int max = 2048)
    {
        string text = Text(data, field);
        if (text.Length > max)
        {
            throw Invalid();
        }
        return text;
    }
    public static Guid Id(JsonObject data, string field) => Guid.TryParseExact(Text(data, field), "D", out var id) && id != Guid.Empty ? id : throw Invalid();
    public static DateTimeOffset Stamp(JsonObject data, string field)
    {
        string text = Text(data, field);
        return System.Text.RegularExpressions.Regex.IsMatch(text, @"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$", System.Text.RegularExpressions.RegexOptions.CultureInvariant) && DateTimeOffset.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var stamp) ? stamp : throw Invalid();
    }
    public static void Keys(JsonObject data, params string[] allowed)
    {
        if (data.Any(row => !allowed.Contains(row.Key, StringComparer.Ordinal)))
        {
            throw Invalid();
        }
    }
    public static DineFault Invalid() => new(400, "validation_failed");
    public static DineFault Missing() => new(404, "resource_not_found");
    public static DineFault Conflict() => new(409, "dine.concurrent_change");
    public static string Time(DateTimeOffset value) => value.ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss.ffffff'Z'", CultureInfo.InvariantCulture);
    public static DateTimeOffset Now(DateTimeOffset? previous = null)
    {
        var now = DateTimeOffset.UtcNow;
        now = new DateTimeOffset(now.Ticks / 10 * 10, TimeSpan.Zero);
        return previous >= now ? previous.Value.AddTicks(10) : now;
    }
    public static JsonNode? Clone(JsonNode? node) => node?.DeepClone();
    public static JsonObject Pick(JsonObject node, params string[] fields)
    {
        var result = new JsonObject();
        foreach (string field in fields)
        {
            if (node.ContainsKey(field))
            {
                result[field] = Clone(node[field]);
            }
        }
        return result;
    }
    public static string Fingerprint(JsonNode node) => Convert.ToHexString(MD5.HashData(Encoding.UTF8.GetBytes(Canonical(node).ToJsonString()))).ToLowerInvariant();
    private static JsonNode Canonical(JsonNode node) => node switch
    {
        JsonObject obj => new JsonObject(obj.OrderBy(row => row.Key, StringComparer.Ordinal).Select(row => new KeyValuePair<string, JsonNode?>(row.Key, row.Value is null ? null : Canonical(row.Value)))),
        JsonArray array => new JsonArray(array.Select(value => value is null ? null : Canonical(value)).ToArray()),
        _ => node.DeepClone()
    };
    public static JsonNode? Wire(JsonNode? node, bool incoming = false) => node switch
    {
        JsonObject obj => ConvertObject(obj, incoming),
        JsonArray array => new JsonArray(array.Select(value => Wire(value, incoming)).ToArray()),
        _ => Clone(node)
    };
    private static JsonObject ConvertObject(JsonObject obj, bool incoming)
    {
        var result = new JsonObject();
        foreach (var row in obj)
        {
            string key = incoming ? ToSnake(row.Key) : ToCamel(row.Key);
            if (result.ContainsKey(key))
            {
                throw Invalid();
            }
            result[key] = Wire(row.Value, incoming);
        }
        return result;
    }
    private static string ToSnake(string key) => string.Concat(key.Select((character, index) => char.IsUpper(character) ? (index == 0 ? "" : "_") + char.ToLowerInvariant(character) : character.ToString()));
    private static string ToCamel(string key)
    {
        var parts = key.Split('_');
        return parts[0] + string.Concat(parts.Skip(1).Select(part => part.Length == 0 ? "" : char.ToUpperInvariant(part[0]) + part[1..]));
    }
}
