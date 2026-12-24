using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class PostgresLegacyTenantTests
{
    [TestMethod]
    public async Task Imported_free_menu_above_standard_limits_can_publish_edit_and_restore_without_paid_access()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        var workspace = await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization);
        var settings = JsonData.Object(workspace.Settings);
        settings["legacy_import"] = new JsonObject
        {
            ["source"] = "tcoqdlcjimjjlvuuafgw",
            ["user_id"] = Guid.NewGuid().ToString(),
            ["quota_baseline"] = new JsonObject
            {
                ["menus"] = 1,
                ["categories_by_menu"] = new JsonObject { [menu.ToString()] = 13 },
                ["products_by_category"] = new JsonObject { [category.ToString()] = 12 }
            }
        };
        workspace.Settings = settings.ToJsonString();
        await f.Database.SaveChangesAsync();
        for (int i = 1; i < 13; i++)
        {
            await f.CategoryAsync(menu);
        }
        JsonObject product = new();
        for (int i = 0; i < 12; i++)
        {
            product = await f.ProductAsync(menu, category, "Synthetic coffee " + i);
        }
        var draft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(draft, "source_token"), 0, CancellationToken.None);
        await f.Menus.SaveProductAsync(f.Organization, menu, Guid.Parse(JsonData.Text(product, "id")), new()
        {
            ["name"] = "Updated synthetic coffee",
            ["price_minor"] = 15000,
            ["category_id"] = category.ToString()
        }, JsonData.Text(product, "updated_at"), CancellationToken.None);
        f.Database.ChangeTracker.Clear();
        var publication = await f.Database.Publications.SingleAsync(p => p.MenuId == menu);
        Assert.AreEqual(2, publication.Version);
        var publishedProduct = MenuTree.Product(JsonData.Object(publication.Snapshot), Guid.Parse(JsonData.Text(product, "id")));
        Assert.AreEqual(15000, JsonData.Int(publishedProduct, "price_minor"));

        var categoryFault = await Assert.ThrowsExactlyAsync<DineFault>(() => f.CategoryAsync(menu));
        Assert.AreEqual(409, categoryFault.Status);
        f.Database.ChangeTracker.Clear();
        var productFault = await Assert.ThrowsExactlyAsync<DineFault>(() => f.ProductAsync(menu, category));
        Assert.AreEqual(409, productFault.Status);
        f.Database.ChangeTracker.Clear();

        var backup = await f.Menus.BackupAsync(f.Organization, menu, CancellationToken.None);
        var row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.DeleteAsync(f.Organization, menu, "menu", menu, JsonData.Time(row.UpdatedAt), CancellationToken.None);
        var restored = await f.Menus.ImportAsync(f.Organization, new(), Guid.Parse(JsonData.Text(backup, "id")), CancellationToken.None);
        Guid restoredId = Guid.Parse(JsonData.Text(restored, "id"));
        var restoredRow = await f.Menus.MenuAsync(f.Organization, restoredId, CancellationToken.None);
        Assert.AreNotEqual(menu, restoredId);
        Assert.AreEqual(13, restoredRow.CategoryCount);
        Assert.AreEqual(12, restoredRow.ProductCount);
        Assert.IsTrue(MenuTree.Products(JsonData.Object(restoredRow.Draft)).Any(p =>
            JsonData.Text(p, "name") == "Updated synthetic coffee" && JsonData.Int(p, "price_minor") == 15000));
        Assert.IsFalse(JsonData.Bool(JsonData.Object(restoredRow.Draft), "is_active"));
        await f.Menus.SaveMenuAsync(f.Organization, restoredId, new()
        {
            ["name"] = restoredRow.Name,
            ["is_active"] = true
        }, JsonData.Time(restoredRow.UpdatedAt), CancellationToken.None);
        var restoredDraft = await f.Menus.DraftAsync(f.Organization, restoredId, CancellationToken.None);
        await f.Menus.ChangePublicationAsync(f.Organization, restoredId, "publish", JsonData.Text(restoredDraft, "source_token"), 0, CancellationToken.None);
        Assert.IsFalse(WorkspaceData.Paid(JsonData.Object((await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization)).Settings)));
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.Menus.MenuAsync(Guid.NewGuid(), restoredId, CancellationToken.None));
    }
}
