using System.Text.Json.Nodes;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class LegacyTenantEntitlementsTests
{
    private static JsonObject ImportedSettings() => new()
    {
        ["dine_subscription"] = new JsonObject { ["plan"] = "free", ["status"] = "active" },
        ["legacy_import"] = new JsonObject
        {
            ["source"] = "tcoqdlcjimjjlvuuafgw",
            ["user_id"] = "7e4b5771-c74e-4192-812e-9966680b9a66",
            ["source_app_metadata"] = new JsonObject { ["dine_custom_domain_exception"] = "mmos.coffee" },
            ["quota_baseline"] = new JsonObject
            {
                ["menus"] = 1,
                ["categories_by_menu"] = new JsonObject { ["menu-id"] = 13 },
                ["products_by_category"] = new JsonObject { ["category-id"] = 12 }
            }
        }
    };

    [TestMethod]
    public void Imported_legacy_plan_keeps_free_status_and_only_preserves_its_exact_existing_allowances()
    {
        var settings = ImportedSettings();
        Assert.IsFalse(WorkspaceData.Paid(settings));
        Assert.AreEqual(1, LegacyTenantEntitlements.MenuLimit(settings, 1));
        Assert.AreEqual(13, LegacyTenantEntitlements.CategoryLimit(settings, "menu-id", 6));
        Assert.AreEqual(6, LegacyTenantEntitlements.CategoryLimit(settings, "another-menu", 6));
        Assert.AreEqual(12, LegacyTenantEntitlements.ProductLimit(settings, "category-id", 10));
        Assert.AreEqual(10, LegacyTenantEntitlements.ProductLimit(settings, "new-category", 10));
        Assert.IsTrue(LegacyTenantEntitlements.AllowsCustomDomain(settings, "mmos.coffee"));
        Assert.IsFalse(LegacyTenantEntitlements.AllowsCustomDomain(settings, "www.mmos.coffee"));
        Assert.IsFalse(LegacyTenantEntitlements.AllowsCustomDomain(settings, "other.example"));
    }

    [TestMethod]
    public void Ordinary_free_workspaces_cannot_inherit_legacy_allowances()
    {
        var settings = WorkspaceData.Defaults();
        Assert.AreEqual(1, LegacyTenantEntitlements.MenuLimit(settings, 1));
        Assert.AreEqual(6, LegacyTenantEntitlements.CategoryLimit(settings, "menu-id", 6));
        Assert.AreEqual(10, LegacyTenantEntitlements.ProductLimit(settings, "category-id", 10));
        Assert.IsFalse(LegacyTenantEntitlements.AllowsCustomDomain(settings, "mmos.coffee"));
        settings["legacy_import"] = new JsonObject { ["source"] = "attacker", ["user_id"] = Guid.NewGuid().ToString(), ["quota_baseline"] = new JsonObject { ["menus"] = 100 } };
        Assert.AreEqual(1, LegacyTenantEntitlements.MenuLimit(settings, 1));
    }

    [TestMethod]
    public void Free_business_edits_can_retain_and_change_existing_over_limit_links_but_cannot_add_more()
    {
        var existing = new JsonArray(
            new JsonObject { ["platform"] = "Instagram", ["url"] = "https://instagram.com/one" },
            new JsonObject { ["platform"] = "Facebook", ["url"] = "https://facebook.com/one" });
        var next = new JsonObject { ["company_name"] = "Imported café", ["social_links"] = existing.DeepClone() };
        Assert.IsNotNull(WorkspaceData.Business(next, false, new JsonObject { ["social_links"] = existing.DeepClone() }, 2));
        ((JsonObject)next["social_links"]![1]!)!["url"] = "https://facebook.com/updated";
        Assert.IsNotNull(WorkspaceData.Business(next, false, new JsonObject { ["social_links"] = existing.DeepClone() }, 2));
        ((JsonArray)next["social_links"]!).Add(new JsonObject { ["platform"] = "X", ["url"] = "https://x.com/one" });
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(next, false, new JsonObject { ["social_links"] = existing.DeepClone() }, 2));
    }
}
