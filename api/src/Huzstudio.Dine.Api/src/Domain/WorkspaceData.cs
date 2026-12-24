using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace Huzstudio.Dine;

public static class WorkspaceData
{
    public static JsonObject Defaults() => new() { ["business_information"] = new JsonObject(), ["onboarding_completed"] = false, ["onboarding_completed_steps"] = 0, ["dine_locale"] = "tr", ["qr_designs"] = new JsonObject(), ["dine_subscription"] = new JsonObject { ["plan"] = "free", ["status"] = "active" } };
    public static bool Paid(JsonObject workspace, DateTimeOffset? now = null)
    {
        if (workspace["dine_subscription"] is not JsonObject subscription)
        {
            return false;
        }
        string plan = JsonData.Text(subscription, "plan"), status = JsonData.Text(subscription, "status");
        return plan is "monthly" or "annual" && status == "active" && (subscription["expires_at"] is null || DateTimeOffset.TryParse(JsonData.Text(subscription, "expires_at"), out var expiry) && expiry > (now ?? DateTimeOffset.UtcNow));
    }
    public static void RequireNoAdminBillingCommand(JsonObject settings)
    {
        if (settings["billing_admin_pending"] is not null)
        {
            throw new DineFault(409, "dine.billing_command_pending");
        }
    }
    public static JsonObject Business(JsonObject input, bool paid, JsonObject? previous = null, int? socialLinkLimit = null)
    {
        if (input.Any(row => row.Value is null))
        {
            throw JsonData.Invalid();
        }
        JsonData.Keys(input, "company_name", "company_title", "working_hours", "company_description", "social_links", "logo_key", "cover_key", "contact_phone", "contact_email", "map_url", "opening_hours", "special_closures", "company_address");
        var result = new JsonObject { ["company_name"] = JsonData.Name(input, "company_name"), ["company_title"] = JsonData.Limited(input, "company_title", 160).Trim(), ["working_hours"] = JsonData.Limited(input, "working_hours", 160).Trim(), ["company_description"] = JsonData.Limited(input, "company_description"), ["company_address"] = JsonData.Limited(input, "company_address", 500).Trim(), ["logo_key"] = JsonData.Limited(input, "logo_key", 300), ["cover_key"] = JsonData.Limited(input, "cover_key", 300) };
        foreach (string field in new[] { "contact_phone", "contact_email", "map_url" })
        {
            string text = JsonData.Limited(input, field, field == "map_url" ? 500 : field == "contact_phone" ? 30 : 254).Trim();
            if (text.Length > 0)
            {
                if (field == "contact_phone" && (!Regex.IsMatch(text, "^\\+?[0-9 ()-]+$", RegexOptions.CultureInvariant) || !Regex.IsMatch(Regex.Replace(text, "[ ()-]", ""), "^\\+?[0-9]{7,15}$", RegexOptions.CultureInvariant)) || field == "contact_email" && (!System.Net.Mail.MailAddress.TryCreate(text, out var address) || address.Address != text) || field == "map_url" && (!Uri.TryCreate(text, UriKind.Absolute, out var uri) || uri.Scheme != "https" || uri.UserInfo.Length > 0 || !(uri.Host is "maps.app.goo.gl" or "maps.google.com" || (uri.Host is "google.com" or "www.google.com") && uri.AbsolutePath.StartsWith("/maps", StringComparison.Ordinal))))
                {
                    throw JsonData.Invalid();
                }
            }
            result[field] = text;
        }
        foreach (string field in new[] { "social_links", "opening_hours", "special_closures" })
        {
            var array = input[field] is null ? new JsonArray() : JsonData.Array(input[field]);
            int max = field == "social_links" ? 20 : field == "opening_hours" ? 7 : 50;
            if (array.Count > max)
            {
                throw JsonData.Invalid();
            }
            int limit = field == "social_links" ? socialLinkLimit ?? (paid ? 20 : 1) : 0;
            int previousCount = previous?[field] is JsonArray oldArray ? oldArray.Count : 0;
            if (!paid && array.Count > limit && array.Count > previousCount)
            {
                throw new DineFault(409, "dine.paid_feature");
            }
            result[field] = array.DeepClone();
        }
        foreach (var node in JsonData.Array(result["social_links"]))
        {
            var link = JsonData.Obj(node);
            JsonData.Keys(link, "platform", "url");
            string url = JsonData.Text(link, "url");
            if (!new[] { "Instagram", "Facebook", "LinkedIn", "X", "Threads", "WhatsApp", "İnternet adresi", "YouTube", "TikTok", "Telegram", "Pinterest", "Google Maps", "Snapchat", "Discord", "Diğer" }.Contains(JsonData.Text(link, "platform"), StringComparer.Ordinal) || !Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("https" or "http") || url.Length > 500)
            {
                throw JsonData.Invalid();
            }
        }
        ValidateHours(JsonData.Array(result["opening_hours"]));
        ValidateClosures(JsonData.Array(result["special_closures"]));
        if (System.Text.Encoding.UTF8.GetByteCount(result.ToJsonString(JsonData.Utf8Options)) > 65536)
        {
            throw JsonData.Invalid();
        }
        return result;
    }
    private static void ValidateHours(JsonArray hours)
    {
        if (hours.Count != 0 && hours.Count != 7)
        {
            throw JsonData.Invalid();
        }
        var days = new HashSet<int>();
        foreach (var node in hours)
        {
            var day = JsonData.Obj(node);
            JsonData.Keys(day, "day", "closed", "all_day", "opens", "closes");
            int number = JsonData.Int(day, "day", -1);
            bool closed = JsonData.Bool(day, "closed"), allDay = JsonData.Bool(day, "all_day");
            string opens = JsonData.Text(day, "opens"), closes = JsonData.Text(day, "closes");
            bool Time(string value) => Regex.IsMatch(value, "^(?:[01][0-9]|2[0-3]):[0-5][0-9]$", RegexOptions.CultureInvariant);
            if (number < 0 || number > 6 || !days.Add(number) || !day.ContainsKey("closed") || !day.ContainsKey("opens") || !day.ContainsKey("closes") || (!Time(opens) && opens != "") || (!Time(closes) && closes != "") || !closed && !allDay && (!Time(opens) || !Time(closes) || opens == closes))
            {
                throw JsonData.Invalid();
            }
        }
    }
    private static void ValidateClosures(JsonArray closures)
    {
        var dates = new HashSet<string>();
        foreach (var node in closures)
        {
            var closure = JsonData.Obj(node);
            JsonData.Keys(closure, "date", "reason");
            string text = JsonData.Text(closure, "date");
            if (!Regex.IsMatch(text, "^20[0-9]{2}-[0-9]{2}-[0-9]{2}$", RegexOptions.CultureInvariant) || !DateOnly.TryParseExact(text, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out _) || !dates.Add(text) || JsonData.Limited(closure, "reason", 120).Trim().Length > 120)
            {
                throw JsonData.Invalid();
            }
        }
    }
    public static void Update(JsonObject settings, JsonObject input)
    {
        JsonData.Keys(input, "business_information", "expected_revision", "onboarding_completed_steps", "onboarding_completed", "qr_designs", "dine_locale");
        if (input["business_information"] is JsonObject business)
        {
            bool paid = Paid(settings);
            settings["business_information"] = Business(business, paid, settings["business_information"] as JsonObject,
                LegacyTenantEntitlements.SocialLinkLimit(settings, paid ? 20 : 1));
        }
        if (input.ContainsKey("onboarding_completed_steps"))
        {
            int step = JsonData.Int(input, "onboarding_completed_steps");
            if (step < 0 || step > 5 || step > JsonData.Int(settings, "onboarding_completed_steps") + 1)
            {
                throw JsonData.Invalid();
            }
            settings["onboarding_completed_steps"] = Math.Max(step, JsonData.Int(settings, "onboarding_completed_steps"));
        }
        if (input.ContainsKey("onboarding_completed"))
        {
            bool complete = JsonData.Bool(input, "onboarding_completed");
            if (complete && (JsonData.Int(settings, "onboarding_completed_steps") < 4 || settings["business_information"] is not JsonObject b || JsonData.Text(b, "company_name").Length == 0))
            {
                throw JsonData.Invalid();
            }
            settings["onboarding_completed"] = complete;
        }
        if (input["qr_designs"] is JsonObject designs)
        {
            if (designs.Count > 20 || designs.ToJsonString().Length > 128 * 1024)
            {
                throw JsonData.Invalid();
            }
            settings["qr_designs"] = designs.DeepClone();
        }
        if (input.ContainsKey("dine_locale"))
        {
            string locale = JsonData.Text(input, "dine_locale");
            if (locale is not ("tr" or "en"))
            {
                throw JsonData.Invalid();
            }
            settings["dine_locale"] = locale;
        }
    }
}
