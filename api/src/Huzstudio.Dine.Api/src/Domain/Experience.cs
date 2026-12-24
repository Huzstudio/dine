using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace Huzstudio.Dine;

public static class Experience
{
    private static readonly string[] Languages = ["tr", "en", "de", "ar"];
    private static readonly string[] Templates = ["classic", "market", "brunch", "pastel", "columns", "ledger", "editorial", "bistro", "garden", "bahce"];
    public static JsonObject Validate(JsonObject input)
    {
        if (input.Any(row => row.Value is null))
        {
            throw JsonData.Invalid();
        }
        JsonData.Keys(input, "default_language", "languages", "brand_color", "template", "template_images", "bahce", "theme", "layout", "timezone", "windows", "campaigns", "translations");
        string language = JsonData.Text(input, "default_language", "tr"), template = JsonData.Text(input, "template", "classic"), theme = JsonData.Text(input, "theme", "light"), layout = JsonData.Text(input, "layout", "cards"), zone = JsonData.Text(input, "timezone", "Europe/Istanbul");
        var languages = input["languages"] is null ? new JsonArray("tr") : MenuTree.Texts(input["languages"], 4, 2);
        if (!Languages.Contains(language) || !Templates.Contains(template) || theme is not ("light" or "dark") || layout is not ("cards" or "list") || languages.Count < 1 || languages.Any(value => !Languages.Contains(value!.GetValue<string>())) || languages.Select(value => value!.GetValue<string>()).Distinct().Count() != languages.Count || !languages.Any(value => value!.GetValue<string>() == language) || zone.Length > 64)
        {
            throw JsonData.Invalid();
        }
        try
        {
            _ = TimeZoneInfo.FindSystemTimeZoneById(zone);
        }
        catch (TimeZoneNotFoundException) { throw JsonData.Invalid(); }
        catch (InvalidTimeZoneException) { throw JsonData.Invalid(); }
        var bahce = input["bahce"] is null ? new JsonObject() : JsonData.Obj(input["bahce"]);
        JsonData.Keys(bahce, "accent_primary", "accent_secondary", "show_cover", "show_logo", "show_name", "show_title", "show_description", "show_product_details");
        string secondary = Color(bahce, "accent_secondary", "#ff00a8");
        if (secondary.Equals("#00f5ff", StringComparison.OrdinalIgnoreCase))
        {
            secondary = "#ff00a8";
        }
        var appearance = new JsonObject { ["accent_primary"] = Color(bahce, "accent_primary", "#fefe02"), ["accent_secondary"] = secondary, ["show_cover"] = JsonData.Bool(bahce, "show_cover", true), ["show_logo"] = JsonData.Bool(bahce, "show_logo", true), ["show_name"] = JsonData.Bool(bahce, "show_name", true), ["show_title"] = JsonData.Bool(bahce, "show_title", true), ["show_description"] = JsonData.Bool(bahce, "show_description"), ["show_product_details"] = JsonData.Bool(bahce, "show_product_details", true) };
        var windows = input["windows"] is null ? new JsonArray() : JsonData.Array(input["windows"]);
        if (windows.Count > 28)
        {
            throw JsonData.Invalid();
        }
        foreach (var node in windows)
        {
            var window = JsonData.Obj(node);
            JsonData.Keys(window, "day", "start", "end");
            int day = JsonData.Int(window, "day", -1);
            string start = JsonData.Text(window, "start"), end = JsonData.Text(window, "end");
            if (day < 0 || day > 6 || !Time(start) || !Time(end) || start == end)
            {
                throw JsonData.Invalid();
            }
        }
        var campaigns = input["campaigns"] is null ? new JsonArray() : JsonData.Array(input["campaigns"]);
        if (campaigns.Count > 100)
        {
            throw JsonData.Invalid();
        }
        var seen = new HashSet<Guid>();
        foreach (var node in campaigns)
        {
            var campaign = JsonData.Obj(node);
            JsonData.Keys(campaign, "product_id", "label", "price_minor", "starts_at", "ends_at");
            var id = JsonData.Id(campaign, "product_id");
            _ = JsonData.Name(campaign, "label", 80);
            _ = MenuTree.Price(campaign);
            if (!seen.Add(id) || JsonData.Stamp(campaign, "starts_at") >= JsonData.Stamp(campaign, "ends_at"))
            {
                throw JsonData.Invalid();
            }
        }
        var translations = input["translations"] is null ? new JsonObject() : JsonData.Obj(input["translations"]);
        foreach (var row in translations)
        {
            if (!Languages.Contains(row.Key))
            {
                throw JsonData.Invalid();
            }
            var values = JsonData.Obj(row.Value);
            if (values.Count > 2000)
            {
                throw JsonData.Invalid();
            }
            foreach (var translated in values)
            {
                if (!Guid.TryParseExact(translated.Key, "D", out _))
                {
                    throw JsonData.Invalid();
                }
                var fields = JsonData.Obj(translated.Value);
                JsonData.Keys(fields, "name", "description", "ingredients", "allergens");
                _ = JsonData.Limited(fields, "name", 160);
                _ = JsonData.Limited(fields, "description");
                _ = JsonData.Limited(fields, "ingredients");
                if (fields.ContainsKey("name"))
                {
                    fields["name"] = JsonData.Text(fields, "name").Trim();
                }
                if (fields.ContainsKey("allergens"))
                {
                    var allergens = JsonData.Array(fields["allergens"]);
                    if (allergens.Count > 30 || allergens.Any(a => a is null || a.GetValueKind() != JsonValueKind.String || a.GetValue<string>().Length > 80))
                    {
                        throw JsonData.Invalid();
                    }
                }
            }
        }
        var result = new JsonObject { ["default_language"] = language, ["languages"] = languages.DeepClone(), ["brand_color"] = Color(input, "brand_color", "#17653e"), ["template"] = template, ["template_images"] = JsonData.Bool(input, "template_images", true), ["bahce"] = appearance, ["theme"] = theme, ["layout"] = layout, ["timezone"] = zone, ["windows"] = windows.DeepClone(), ["campaigns"] = campaigns.DeepClone(), ["translations"] = translations.DeepClone() };
        if (Encoding.UTF8.GetByteCount(result.ToJsonString(JsonData.Utf8Options)) > 512 * 1024)
        {
            throw JsonData.Invalid();
        }
        return result;
    }
    private static bool Time(string value) => Regex.IsMatch(value, "^([01][0-9]|2[0-3]):[0-5][0-9]$", RegexOptions.CultureInvariant);
    private static string Color(JsonObject input, string key, string fallback)
    {
        string color = JsonData.Text(input, key, fallback);
        return Regex.IsMatch(color, "^#[a-fA-F0-9]{6}$", RegexOptions.CultureInvariant) ? color : throw JsonData.Invalid();
    }
    public static bool Scheduled(JsonObject experience, DateTimeOffset now)
    {
        var windows = JsonData.Array(experience["windows"]);
        if (windows.Count == 0)
        {
            return true;
        }
        DateTimeOffset local = TimeZoneInfo.ConvertTime(now, TimeZoneInfo.FindSystemTimeZoneById(JsonData.Text(experience, "timezone")));
        int day = (int)local.DayOfWeek;
        string time = local.ToString("HH:mm", System.Globalization.CultureInfo.InvariantCulture);
        return windows.Select(JsonData.Obj).Any(window => { int d = JsonData.Int(window, "day"); string start = JsonData.Text(window, "start"), end = JsonData.Text(window, "end"); return string.CompareOrdinal(start, end) < 0 ? d == day && string.CompareOrdinal(time, start) >= 0 && string.CompareOrdinal(time, end) < 0 : d == day && string.CompareOrdinal(time, start) >= 0 || (d + 1) % 7 == day && string.CompareOrdinal(time, end) < 0; });
    }
    public static JsonObject Free(JsonObject input)
    {
        var value = input.DeepClone().AsObject();
        if (new[] { "editorial", "bistro", "garden" }.Contains(JsonData.Text(value, "template")))
        {
            value["template"] = "classic";
        }
        value["languages"] = new JsonArray(JsonData.Text(value, "default_language", "tr"));
        value["windows"] = new JsonArray();
        value["campaigns"] = new JsonArray();
        value["translations"] = new JsonObject();
        return value;
    }
    public static void CheckPlan(JsonObject next, JsonObject? previous, bool paid)
    {
        if (paid)
        {
            return;
        }
        foreach (string key in new[] { "languages", "windows", "campaigns", "translations", "template" })
        {
            bool premium = key switch
            {
                "languages" => JsonData.Array(next[key]).Count > 1,
                "template" => new[] { "editorial", "bistro", "garden" }.Contains(JsonData.Text(next, key)),
                "translations" => JsonData.Obj(next[key]).Count > 0,
                _ => JsonData.Array(next[key]).Count > 0
            };
            if (premium && !JsonNode.DeepEquals(next[key], previous?[key]))
            {
                throw new DineFault(409, "dine.paid_feature");
            }
        }
    }
}
