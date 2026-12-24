using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class PostgresMenuTests
{
    [TestMethod]
    public async Task Draft_edits_stay_private_until_product_save_atomically_republishes_all_saved_changes()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        var product = await f.ProductAsync(menu, category);
        var draft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(draft, "source_token"), 0, CancellationToken.None);
        var row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.SaveMenuAsync(f.Organization, menu, new()
        {
            ["name"] = "Kaydedilmiş yeni başlık",
            ["description"] = "",
            ["currency"] = "TRY",
            ["is_active"] = true
        }, JsonData.Time(row.UpdatedAt), CancellationToken.None);
        f.Database.ChangeTracker.Clear();
        var before = await f.Database.Publications.SingleAsync(p => p.MenuId == menu);
        Assert.AreEqual("Menü", JsonData.Text(JsonData.Object(before.Snapshot), "name"));
        await f.Menus.SaveProductAsync(f.Organization, menu, Guid.Parse(JsonData.Text(product, "id")), new()
        {
            ["name"] = "Kahve",
            ["price_minor"] = 15000,
            ["category_id"] = category.ToString()
        }, JsonData.Text(product, "updated_at"), CancellationToken.None);
        f.Database.ChangeTracker.Clear();
        var after = await f.Database.Publications.SingleAsync(p => p.MenuId == menu);
        Assert.AreEqual("Kaydedilmiş yeni başlık", JsonData.Text(JsonData.Object(after.Snapshot), "name"));
        Assert.AreEqual(15000, JsonData.Int(JsonData.Obj(JsonData.Object(after.Snapshot)["categories"]![0]!["products"]![0]), "price_minor"));
        Assert.AreEqual(2, after.Version);
        Assert.AreEqual(2, await f.Database.Versions.CountAsync(v => v.MenuId == menu));
    }
    [TestMethod]
    public async Task Failed_auto_publication_rolls_product_save_back_and_preserves_current_snapshot()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        var product = await f.ProductAsync(menu, category);
        var draft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(draft, "source_token"), 0, CancellationToken.None);
        var body = new JsonObject { ["name"] = "Broken", ["price_minor"] = 999, ["category_id"] = category.ToString(), ["option_groups"] = new JsonArray(new JsonObject { ["name"] = "Required", ["kind"] = "addon", ["min_selections"] = 1, ["max_selections"] = 1, ["options"] = new JsonArray(new JsonObject { ["name"] = "Unavailable", ["price_minor"] = 0, ["is_available"] = false }) }) };
        var fault = await Assert.ThrowsExactlyAsync<DineFault>(() => f.Menus.SaveProductAsync(f.Organization, menu, Guid.Parse(JsonData.Text(product, "id")), body, JsonData.Text(product, "updated_at"), CancellationToken.None));
        Assert.AreEqual(409, fault.Status);
        f.Database.ChangeTracker.Clear();
        var row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        Assert.AreEqual("Kahve", JsonData.Text(MenuTree.Product(JsonData.Object(row.Draft), Guid.Parse(JsonData.Text(product, "id"))), "name"));
        Assert.AreEqual(1, await f.Database.Versions.CountAsync(v => v.MenuId == menu));
    }
    [TestMethod]
    public async Task Stale_writes_foreign_organization_and_plan_bypasses_are_rejected()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync();
        var row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        string stamp = JsonData.Time(row.UpdatedAt);
        await f.Menus.SaveMenuAsync(f.Organization, menu, new()
        {
            ["name"] = "First"
        }, stamp, CancellationToken.None);
        var stale = await Assert.ThrowsExactlyAsync<DineFault>(() => f.Menus.SaveMenuAsync(f.Organization, menu, new() { ["name"] = "Second" }, stamp, CancellationToken.None));
        Assert.AreEqual(409, stale.Status);
        var other = await Assert.ThrowsExactlyAsync<DineFault>(() => f.Menus.MenuAsync(Guid.NewGuid(), menu, CancellationToken.None));
        Assert.AreEqual(404, other.Status);
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.MenuAsync("Over free plan"));
        for (int i = 0; i < 6; i++)
        {
            await f.CategoryAsync(menu);
        }
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.CategoryAsync(menu));
    }
    [TestMethod]
    public async Task Public_reads_only_current_published_snapshot_and_unpublish_hides_it()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        await f.ProductAsync(menu, category);
        var ws = await f.Database.Workspaces.SingleAsync(w => w.OrganizationId == f.Organization);
        var publicData = new PublicService(f.Database, new AllowedPublicationAccess());
        Assert.AreEqual(0, (await publicData.MenusAsync(ws.Id, null, CancellationToken.None)).Count);
        var draft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        var publication = await f.Menus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(draft, "source_token"), 0, CancellationToken.None);
        Assert.AreEqual(1, (await publicData.MenusAsync(ws.Id, null, CancellationToken.None)).Count);
        await f.Menus.ChangePublicationAsync(f.Organization, menu, "unpublish", "irrelevant-source-on-unpublish", JsonData.Int(publication, "revision"), CancellationToken.None);
        Assert.AreEqual(0, (await publicData.MenusAsync(ws.Id, null, CancellationToken.None)).Count);
        Assert.AreEqual(1, await f.Database.Versions.CountAsync(v => v.MenuId == menu));
    }
    [TestMethod]
    public async Task Existing_version_activation_preserves_snapshot_and_version_after_unpublished_draft_edits()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        await f.ProductAsync(menu, category);
        var draft = await f.Menus.DraftAsync(f.Organization, menu, CancellationToken.None);
        var published = await f.Menus.ChangePublicationAsync(f.Organization, menu, "publish", JsonData.Text(draft, "source_token"), 0, CancellationToken.None);
        var hidden = await f.Menus.ChangePublicationAsync(f.Organization, menu, "unpublish", "", JsonData.Int(published, "revision"), CancellationToken.None);
        var row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.SaveMenuAsync(f.Organization, menu, new()
        {
            ["name"] = "Private draft"
        }, JsonData.Time(row.UpdatedAt), CancellationToken.None);
        var active = await f.Menus.ChangePublicationAsync(f.Organization, menu, "activate", "", JsonData.Int(hidden, "revision"), CancellationToken.None);
        Assert.AreEqual(1, JsonData.Int(active, "version"));
        f.Database.ChangeTracker.Clear();
        Assert.AreEqual("Menü", JsonData.Text(JsonData.Object((await f.Database.Publications.SingleAsync(p => p.MenuId == menu)).Snapshot), "name"));
    }
    [TestMethod]
    public async Task Backup_deletion_and_restore_regenerate_ids_and_preserve_content_without_changing_live_menu()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        await f.ProductAsync(menu, category);
        var backup = await f.Menus.BackupAsync(f.Organization, menu, CancellationToken.None);
        var row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        await f.Menus.DeleteAsync(f.Organization, menu, "menu", menu, JsonData.Time(row.UpdatedAt), CancellationToken.None);
        var restored = await f.Menus.ImportAsync(f.Organization, new(), Guid.Parse(JsonData.Text(backup, "id")), CancellationToken.None);
        Assert.AreNotEqual(menu.ToString(), JsonData.Text(restored, "id"));
        var restoredRow = await f.Menus.MenuAsync(f.Organization, Guid.Parse(JsonData.Text(restored, "id")), CancellationToken.None);
        Assert.AreEqual(1, restoredRow.CategoryCount);
        Assert.AreEqual(1, restoredRow.ProductCount);
        Assert.AreNotEqual(category.ToString(), JsonData.Text(JsonData.Obj(MenuTree.Categories(JsonData.Object(restoredRow.Draft))[0]), "id"));
        Assert.AreEqual(0, await f.Database.Publications.CountAsync(p => p.OrganizationId == f.Organization));
    }
    [TestMethod]
    public async Task Jsonpath_container_lookup_is_scoped_and_direct_product_options_are_found()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        var product = await f.ProductAsync(menu, category);
        Assert.AreEqual(menu, (await f.Menus.FindContainerAsync(f.Organization, category, true, CancellationToken.None)).Id);
        Assert.AreEqual(menu, (await f.Menus.FindContainerAsync(f.Organization, Guid.Parse(JsonData.Text(product, "id")), false, CancellationToken.None)).Id);
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.Menus.FindContainerAsync(Guid.NewGuid(), category, true, CancellationToken.None));
    }
}
