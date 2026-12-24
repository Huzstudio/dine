using Microsoft.EntityFrameworkCore;
using Microsoft.VisualStudio.TestTools.UnitTesting;

namespace Huzstudio.Dine.Tests;

[TestClass]
[TestCategory("PostgreSQL")]
public sealed class PostgresImportedProductTests
{
    [TestMethod]
    public async Task Imported_product_without_redundant_category_id_can_be_opened_and_saved()
    {
        await using var f = new DineDatabaseFixture();
        await f.InitializeAsync();
        Guid menu = await f.MenuAsync(), category = await f.CategoryAsync(menu);
        var created = await f.ProductAsync(menu, category);
        Guid id = Guid.Parse(JsonData.Text(created, "id"));
        var row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        var imported = JsonData.Object(row.Draft);
        MenuTree.Product(imported, id).Remove("category_id");
        row.Draft = imported.ToJsonString();
        await f.Database.SaveChangesAsync();
        f.Database.ChangeTracker.Clear();
        row = await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None);
        var tree = JsonData.Object(row.Draft);
        var product = MenuTree.Product(tree, id);
        Assert.AreEqual(category.ToString(), JsonData.Text(product, "category_id"));
        Assert.AreEqual(category.ToString(), JsonData.Text(MenuTree.Category(tree, Guid.Parse(JsonData.Text(product, "category_id"))), "id"));
        Assert.IsFalse(JsonData.Object(row.Draft).ToJsonString().Contains("category_id", StringComparison.Ordinal));
        await f.Menus.SaveProductAsync(f.Organization, menu, id, new()
        {
            ["name"] = "Edited imported coffee",
            ["price_minor"] = 19000,
            ["category_id"] = category.ToString()
        }, JsonData.Text(product, "updated_at"), CancellationToken.None);
        f.Database.ChangeTracker.Clear();
        var saved = MenuTree.Product(JsonData.Object((await f.Menus.MenuAsync(f.Organization, menu, CancellationToken.None)).Draft), id);
        Assert.AreEqual(19000, JsonData.Int(saved, "price_minor"));
        Assert.AreEqual(category.ToString(), JsonData.Text(saved, "category_id"));
        await Assert.ThrowsExactlyAsync<DineFault>(() => f.Menus.MenuAsync(Guid.NewGuid(), menu, CancellationToken.None));
    }
}
