using System.Text.Json.Nodes;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class BusinessContractTests
{
    private static JsonObject Business() => new() { ["company_name"] = "Synthetic café" };
    [TestMethod]
    public void Phone_map_and_social_contracts_match_legacy()
    {
        var business = Business();
        business["contact_phone"] = "+90 (555) 123-45-67";
        business["map_url"] = "https://www.google.com/maps/place/test";
        business["social_links"] = new JsonArray(new JsonObject { ["platform"] = "Instagram", ["url"] = "http://example.invalid" });
        Assert.IsNotNull(WorkspaceData.Business(business, false));
        business["contact_phone"] = "123";
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, false));
        business["contact_phone"] = "";
        business["map_url"] = "https://untrusted.example/map";
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, false));
        business["map_url"] = "";
        business["social_links"]![0]!["platform"] = "Unknown";
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, false));
    }
    [TestMethod]
    public void Hours_require_seven_unique_days_and_valid_closed_or_all_day_windows()
    {
        var business = Business();
        var hours = new JsonArray();
        for (int day = 0; day < 7; day++)
        {
            hours.Add(new JsonObject { ["day"] = day, ["closed"] = false, ["opens"] = "09:00", ["closes"] = "18:00" });
        }
        business["opening_hours"] = hours;
        Assert.IsNotNull(WorkspaceData.Business(business, true));
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, false));
        hours[6]!["day"] = 0;
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, true));
        hours[6]!["day"] = 6;
        hours[0]!["opens"] = "18:00";
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, true));
        hours[0]!["all_day"] = true;
        Assert.IsNotNull(WorkspaceData.Business(business, true));
    }
    [TestMethod]
    public void Closures_are_valid_unique_calendar_dates()
    {
        var business = Business();
        business["special_closures"] = new JsonArray(new JsonObject { ["date"] = "2026-02-30" });
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, true));
        business["special_closures"] = new JsonArray(new JsonObject { ["date"] = "2026-12-31" }, new JsonObject { ["date"] = "2026-12-31" });
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Business(business, true));
    }
    [TestMethod]
    public void Workspace_does_not_allow_writing_subscription_or_identity_metadata()
    {
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Update(WorkspaceData.Defaults(), new() { ["dine_subscription"] = new JsonObject { ["plan"] = "annual" } }));
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Update(WorkspaceData.Defaults(), new() { ["email"] = "person@example.invalid" }));
        Assert.ThrowsExactly<DineFault>(() => WorkspaceData.Update(WorkspaceData.Defaults(), new() { ["onboarding_completed"] = true }));
    }
    [TestMethod]
    public void Domain_labels_normalize_required_suffix_and_reject_platform_custom_hosts()
    {
        Assert.AreEqual("cafe-dine", WorkspaceService.Subdomain("CAFE"));
        Assert.AreEqual("cafe-dine", WorkspaceService.Subdomain("cafe-dine"));
        Assert.ThrowsExactly<DineFault>(() => WorkspaceService.Custom("auth.huzstudio.com"));
        Assert.ThrowsExactly<DineFault>(() => WorkspaceService.Custom("127.0.0.1"));
        Assert.ThrowsExactly<DineFault>(() => WorkspaceService.Subdomain("a/b"));
    }
}
