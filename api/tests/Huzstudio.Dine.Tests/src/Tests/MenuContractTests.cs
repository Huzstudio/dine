using System.Text.Json.Nodes;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class MenuContractTests
{
    private static JsonObject Tree() => MenuTree.CreateMenu(new() { ["name"] = "Öğle menüsü" });
    private static JsonObject Product(string name = "Kahve") => MenuTree.CreateProduct(new() { ["name"] = name, ["price_minor"] = 12500 });
    [TestMethod]
    public void Snapshot_is_explicit_public_projection_and_independent_copy()
    {
        var tree = Tree();
        var category = MenuTree.CreateCategory(new()
        {
            ["name"] = "İçecekler"
        });
        var product = Product();
        product["secret_owner"] = "not-public";
        JsonData.Array(category["products"]).Add(product);
        MenuTree.Categories(tree).Add(category);
        var snapshot = MenuTree.Snapshot(tree);
        Assert.AreEqual(1, JsonData.Int(snapshot, "schema_version"));
        var publicProduct = JsonData.Obj(snapshot["categories"]![0]!["products"]![0]);
        Assert.IsFalse(publicProduct.ContainsKey("secret_owner"));
        Assert.IsFalse(publicProduct.ContainsKey("category_id"));
        Assert.IsFalse(publicProduct.ContainsKey("updated_at"));
        Assert.IsFalse(publicProduct.ContainsKey("is_visible"));
        product["name"] = "Changed";
        Assert.AreEqual("Kahve", JsonData.Text(publicProduct, "name"));
    }
    [TestMethod]
    public void Hidden_nodes_are_removed_and_sold_out_products_remain()
    {
        var tree = Tree();
        var category = MenuTree.CreateCategory(new()
        {
            ["name"] = "İçecek"
        });
        var product = Product();
        product["is_available"] = false;
        JsonData.Array(category["products"]).Add(product);
        JsonData.Array(category["products"]).Add(MenuTree.CreateProduct(new()
        {
            ["name"] = "hidden",
            ["price_minor"] = 1,
            ["is_visible"] = false
        }));
        MenuTree.Categories(tree).Add(category);
        var snapshot = MenuTree.Snapshot(tree);
        var products = JsonData.Array(snapshot["categories"]![0]!["products"]);
        Assert.AreEqual(1, products.Count);
        Assert.IsFalse(JsonData.Bool(JsonData.Obj(products[0]), "is_available"));
        category["is_visible"] = false;
        Assert.ThrowsExactly<DineFault>(() => MenuTree.Snapshot(tree));
    }
    [TestMethod]
    public void Inactive_or_empty_menu_cannot_publish_but_can_preview()
    {
        var tree = Tree();
        tree["is_active"] = false;
        Assert.ThrowsExactly<DineFault>(() => MenuTree.Snapshot(tree));
        Assert.IsNotNull(MenuTree.Snapshot(tree, false));
    }
    [TestMethod]
    public void Prices_unknown_fields_and_selection_constraints_are_checked()
    {
        Assert.ThrowsExactly<DineFault>(() => MenuTree.CreateProduct(new() { ["name"] = "x", ["price_minor"] = -1 }));
        Assert.ThrowsExactly<DineFault>(() => MenuTree.CreateProduct(new() { ["name"] = "x", ["price_minor"] = 1, ["owner_id"] = Guid.NewGuid().ToString() }));
        Assert.ThrowsExactly<DineFault>(() => MenuTree.CreateGroup(new() { ["name"] = "Boy", ["kind"] = "portion", ["max_selections"] = 2, ["options"] = new JsonArray(new JsonObject { ["name"] = "Büyük", ["price_minor"] = 500 }) }));
        Assert.ThrowsExactly<DineFault>(() => MenuTree.CreateMenu(new() { ["name"] = "x", ["description"] = (string?)null }));
    }
    [TestMethod]
    public void Fingerprint_covers_hidden_values_and_is_independent_of_jsonb_key_order()
    {
        var first = JsonData.Object("{\"name\":\"A\",\"is_active\":true,\"categories\":[]}");
        var reordered = JsonData.Object("{\"categories\":[],\"is_active\":true,\"name\":\"A\"}");
        Assert.AreEqual(JsonData.Fingerprint(first), JsonData.Fingerprint(reordered));
        reordered["is_active"] = false;
        Assert.AreNotEqual(JsonData.Fingerprint(first), JsonData.Fingerprint(reordered));
        Assert.AreEqual(32, JsonData.Fingerprint(first).Length);
    }
    [TestMethod]
    public void Overnight_schedule_uses_menu_timezone_and_exclusive_end()
    {
        var e = Experience.Validate(new()
        {
            ["timezone"] = "Europe/Istanbul",
            ["windows"] = new JsonArray(new JsonObject { ["day"] = 5, ["start"] = "22:00", ["end"] = "02:00" })
        });
        Assert.IsTrue(Experience.Scheduled(e, DateTimeOffset.Parse("2026-10-23T22:30:00Z")));
        Assert.IsFalse(Experience.Scheduled(e, DateTimeOffset.Parse("2026-10-23T23:00:00Z")));
    }
    [TestMethod]
    public void Experience_defaults_and_downgrade_preserve_stored_premium_data()
    {
        var e = Experience.Validate(new()
        {
            ["template"] = "garden",
            ["languages"] = new JsonArray("tr", "en"),
            ["windows"] = new JsonArray(new JsonObject { ["day"] = 0, ["start"] = "10:00", ["end"] = "11:00" })
        });
        var free = Experience.Free(e);
        Assert.AreEqual("classic", JsonData.Text(free, "template"));
        Assert.AreEqual("garden", JsonData.Text(e, "template"));
        Assert.AreEqual(1, JsonData.Array(free["languages"]).Count);
        Assert.AreEqual(0, JsonData.Array(free["windows"]).Count);
        Assert.AreEqual("#ff00a8", JsonData.Text(JsonData.Obj(e["bahce"]), "accent_secondary"));
    }
    [TestMethod]
    public void Experience_rejects_duplicate_languages_campaigns_and_invalid_timezones()
    {
        Assert.ThrowsExactly<DineFault>(() => Experience.Validate(new() { ["languages"] = new JsonArray("tr", "tr") }));
        Assert.ThrowsExactly<DineFault>(() => Experience.Validate(new() { ["timezone"] = "not/a/timezone" }));
        Assert.ThrowsExactly<DineFault>(() => Experience.Validate(new() { ["windows"] = new JsonArray(new JsonObject { ["day"] = 2, ["start"] = "12:00", ["end"] = "12:00" }) }));
    }
    [TestMethod]
    public void Free_plan_does_not_accept_new_premium_fields_but_keeps_unchanged_values()
    {
        var e = Experience.Validate(new()
        {
            ["template"] = "garden"
        });
        Assert.ThrowsExactly<DineFault>(() => Experience.CheckPlan(e, null, false));
        Experience.CheckPlan(e, e, false);
        var settings = WorkspaceData.Defaults();
        Assert.IsFalse(WorkspaceData.Paid(settings));
        settings["dine_subscription"] = new JsonObject { ["plan"] = "annual", ["status"] = "active", ["expires_at"] = "2000-01-01T00:00:00Z" };
        Assert.IsFalse(WorkspaceData.Paid(settings));
    }
    [TestMethod]
    public void Wire_conversion_preserves_values_and_translation_uuid_keys()
    {
        string id = Guid.NewGuid().ToString();
        var source = new JsonObject { ["price_minor"] = 500, ["translations"] = new JsonObject { ["tr"] = new JsonObject { [id] = new JsonObject { ["name"] = "İçerik" } } } };
        var wire = JsonData.Wire(source);
        Assert.IsNotNull(wire?["priceMinor"]);
        Assert.IsTrue(JsonNode.DeepEquals(source, JsonData.Wire(wire, true)));
    }
}
