using System.Text.Json.Nodes;

namespace Huzstudio.Dine;

public static class LegacyTenantEntitlements
{
    private const string SourceProject = "tcoqdlcjimjjlvuuafgw";

    public static bool IsImported(JsonObject settings)
    {
        if (settings["legacy_import"] is not JsonObject imported ||
            JsonData.Text(imported, "source") != SourceProject ||
            !Guid.TryParse(JsonData.Text(imported, "user_id"), out _))
        {
            return false;
        }

        return imported["quota_baseline"] is JsonObject;
    }

    public static bool AllowsCustomDomain(JsonObject settings, string? hostname)
    {
        if (string.IsNullOrEmpty(hostname))
        {
            return false;
        }

        if (WorkspaceData.Paid(settings))
        {
            return true;
        }

        if (!IsImported(settings) || settings["legacy_import"]?["source_app_metadata"] is not JsonObject metadata)
        {
            return false;
        }

        string exception = JsonData.Text(metadata, "dine_custom_domain_exception");
        if (exception.Length == 0 || exception != exception.ToLowerInvariant() || exception != hostname)
        {
            return false;
        }

        try
        {
            return WorkspaceService.Custom(exception) == hostname;
        }
        catch (DineFault)
        {
            return false;
        }
    }

    public static int MenuLimit(JsonObject settings, int planLimit)
    {
        JsonObject? baseline = Baseline(settings);
        return Math.Max(planLimit, JsonData.Int(baseline ?? new(), "menus"));
    }

    public static int SocialLinkLimit(JsonObject settings, int planLimit)
    {
        JsonObject? baseline = Baseline(settings);
        return Math.Max(planLimit, JsonData.Int(baseline ?? new(), "social_links"));
    }

    public static int CategoryLimit(JsonObject settings, string menuId, int planLimit)
    {
        JsonObject? baseline = Baseline(settings);
        int imported = baseline?["categories_by_menu"] is JsonObject menus
            ? JsonData.Int(menus, menuId)
            : 0;
        return Math.Max(planLimit, imported);
    }

    public static int MaximumCategoryLimit(JsonObject settings, int planLimit)
    {
        JsonObject? baseline = Baseline(settings);
        int imported = baseline?["categories_by_menu"] is JsonObject menus
            ? menus.Select(row => row.Value?.GetValue<int>() ?? 0).DefaultIfEmpty().Max()
            : 0;
        return Math.Max(planLimit, imported);
    }

    public static int ProductLimit(JsonObject settings, string categoryId, int planLimit)
    {
        JsonObject? baseline = Baseline(settings);
        int imported = baseline?["products_by_category"] is JsonObject categories
            ? JsonData.Int(categories, categoryId)
            : 0;
        return Math.Max(planLimit, imported);
    }

    public static int MaximumImportedProductLimit(JsonObject settings, int planLimit)
    {
        JsonObject? baseline = Baseline(settings);
        int imported = baseline?["products_by_category"] is JsonObject categories
            ? categories.Select(row => row.Value?.GetValue<int>() ?? 0).DefaultIfEmpty().Max()
            : 0;
        return Math.Max(planLimit, imported);
    }

    private static JsonObject? Baseline(JsonObject settings) =>
        IsImported(settings) ? settings["legacy_import"]?["quota_baseline"] as JsonObject : null;
}
