using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
namespace Huzstudio.Dine;

public sealed class MenuService(DineDbContext db, DomainAddressPolicy? addresses = null)
{
    private readonly DomainAddressPolicy addressPolicy = addresses ?? DomainAddressPolicy.Default;
    public async Task<WorkspaceRow> WorkspaceAsync(Guid organization, CancellationToken ct, bool locked = false) => await (locked ? db.Workspaces.FromSqlInterpolated($"SELECT * FROM \"Workspaces\" WHERE \"OrganizationId\" = {organization} FOR UPDATE") : db.Workspaces.Where(row => row.OrganizationId == organization)).SingleOrDefaultAsync(ct) ?? throw JsonData.Missing();
    public async Task<MenuRow> MenuAsync(Guid organization, Guid id, CancellationToken ct) => await db.Menus.SingleOrDefaultAsync(row => row.Id == id && row.OrganizationId == organization, ct) ?? throw JsonData.Missing();
    public async Task<MenuRow> FindContainerAsync(Guid org, Guid node, bool category, CancellationToken ct)
    {
        string path = category ? "$.categories[*] ? (@.id == $id)" : "$.categories[*].products[*] ? (@.id == $id)";
        return await db.Menus.FromSqlInterpolated($"SELECT * FROM \"Menus\" WHERE \"OrganizationId\" = {org} AND jsonb_path_exists(\"Draft\", {path}::jsonpath, jsonb_build_object('id', {node.ToString()}::text))").SingleOrDefaultAsync(ct) ?? throw JsonData.Missing();
    }
    public static JsonObject MenuView(MenuRow row, bool includeExperience = true)
    {
        var result = new JsonObject { ["id"] = row.Id.ToString(), ["restaurant_id"] = row.RestaurantId.ToString(), ["name"] = row.Name, ["description"] = row.Description, ["currency"] = row.Currency, ["is_active"] = row.IsActive, ["sort_order"] = row.SortOrder, ["created_at"] = JsonData.Time(row.CreatedAt), ["updated_at"] = JsonData.Time(row.UpdatedAt) };
        if (includeExperience)
        {
            result["experience"] = JsonData.Clone(JsonData.Object(row.Draft)["experience"]);
        }
        return result;
    }
    public async Task<JsonObject> ListAsync(Guid organization, int page, int pageSize, string query, string status, CancellationToken ct)
    {
        if (page < 1 || page > 100000 || pageSize < 1 || pageSize > 100 || query.Length > 160 || status is not ("all" or "active" or "inactive"))
        {
            throw JsonData.Invalid();
        }
        var rows = db.Menus.AsNoTracking().Where(row => row.OrganizationId == organization);
        if (query.Length > 0)
        {
            string pattern = "%" + query.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
            rows = rows.Where(row => EF.Functions.ILike(row.Name, pattern, "\\"));
        }
        if (status != "all")
        {
            bool active = status == "active";
            rows = rows.Where(row => db.Publications.Any(p => p.MenuId == row.Id && p.OrganizationId == organization && p.IsPublished) == active);
        }
        int count = await rows.CountAsync(ct);
        var items = await rows.OrderBy(row => row.SortOrder).ThenBy(row => row.Id).Skip((page - 1) * pageSize).Take(pageSize).Select(row => new MenuRow { Id = row.Id, RestaurantId = row.RestaurantId, Name = row.Name, Description = row.Description, Currency = row.Currency, IsActive = row.IsActive, SortOrder = row.SortOrder, CreatedAt = row.CreatedAt, UpdatedAt = row.UpdatedAt }).ToArrayAsync(ct);
        return Page(items.Select(row => (JsonNode)MenuView(row, false)), count, page, pageSize);
    }
    public static JsonObject Page(IEnumerable<JsonNode> rows, int count, int page, int size) => new() { ["items"] = new JsonArray(rows.ToArray()), ["count"] = count, ["page"] = page, ["page_size"] = size };
    public async Task<JsonObject> CreateAsync(Guid organization, JsonObject input, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var workspace = await WorkspaceAsync(organization, ct, true);
        Ready(workspace);
        bool paid = WorkspaceData.Paid(JsonData.Object(workspace.Settings));
        int count = await db.Menus.CountAsync(row => row.OrganizationId == organization, ct);
        int menuLimit = LegacyTenantEntitlements.MenuLimit(JsonData.Object(workspace.Settings), paid ? 50 : 1);
        if (count >= menuLimit)
        {
            throw new DineFault(409, "dine.plan_limit");
        }
        var tree = MenuTree.CreateMenu(input);
        tree["sort_order"] = (await db.Menus.Where(m => m.OrganizationId == organization).Select(m => (int?)m.SortOrder).MaxAsync(ct) ?? -1) + 1;
        Experience.CheckPlan(JsonData.Obj(tree["experience"]), null, paid);
        var row = new MenuRow { OrganizationId = organization, RestaurantId = workspace.Id, CreatedAt = JsonData.Now(), UpdatedAt = JsonData.Now() };
        Update(row, tree);
        db.Menus.Add(row);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return MenuView(row);
    }
    private static void Ready(WorkspaceRow row)
    {
        if (!JsonData.Bool(JsonData.Object(row.Settings), "onboarding_completed"))
        {
            throw new DineFault(409, "dine.onboarding_required");
        }
    }
    public static void Update(MenuRow row, JsonObject tree)
    {
        row.Name = JsonData.Text(tree, "name");
        row.Description = JsonData.Text(tree, "description");
        row.Currency = JsonData.Text(tree, "currency");
        row.IsActive = JsonData.Bool(tree, "is_active");
        row.SortOrder = JsonData.Int(tree, "sort_order");
        row.CategoryCount = MenuTree.Categories(tree).Count;
        row.ProductCount = MenuTree.Products(tree).Count();
        row.MenuReady = MenuTree.Categories(tree).Select(JsonData.Obj).Any(c => JsonData.Bool(c, "is_visible", true) && JsonData.Array(c["products"]).Select(JsonData.Obj).Any(p => JsonData.Bool(p, "is_visible", true)));
        row.Version = Guid.NewGuid();
        row.UpdatedAt = JsonData.Now(row.UpdatedAt);
        tree["id"] = row.Id.ToString();
        tree["created_at"] = JsonData.Time(row.CreatedAt);
        tree["updated_at"] = JsonData.Time(row.UpdatedAt);
        row.Draft = tree.ToJsonString();
    }
    private static void Stamp(MenuRow row, string? expected)
    {
        if (string.IsNullOrEmpty(expected) || !DateTimeOffset.TryParse(expected, out var stamp) || stamp != row.UpdatedAt)
        {
            throw JsonData.Conflict();
        }
    }
    private async Task<JsonObject> MutateAsync(Guid organization, Guid menuId, Func<MenuRow, JsonObject, WorkspaceRow, Task<JsonObject>> action, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var workspace = await WorkspaceAsync(organization, ct, true);
        Ready(workspace);
        var row = await MenuAsync(organization, menuId, ct);
        var tree = JsonData.Object(row.Draft);
        var result = await action(row, tree, workspace);
        db.Events.Add(new()
        {
            OrganizationId = organization,
            Operation = "menu_mutation",
            Code = "completed"
        });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return result;
    }
    public Task<JsonObject> SaveMenuAsync(Guid org, Guid id, JsonObject input, string expected, CancellationToken ct) => MutateAsync(org, id, (row, tree, workspace) =>
    {
        Stamp(row, expected);
        var replacement = MenuTree.CreateMenu(input);
        replacement["categories"] = tree["categories"]!.DeepClone();
        if (!input.ContainsKey("experience"))
        {
            replacement["experience"] = tree["experience"]!.DeepClone();
        }
        if (!input.ContainsKey("sort_order"))
        {
            replacement["sort_order"] = JsonData.Clone(tree["sort_order"]);
        }
        Experience.CheckPlan(JsonData.Obj(replacement["experience"]), JsonData.Obj(tree["experience"]), WorkspaceData.Paid(JsonData.Object(workspace.Settings)));
        Update(row, replacement);
        return Task.FromResult(MenuView(row));
    }, ct);
    public Task<JsonObject> SaveCategoryAsync(Guid org, Guid menu, Guid? id, JsonObject data, string? expected, CancellationToken ct) => MutateAsync(org, menu, async (row, tree, workspace) =>
    {
        var replacement = MenuTree.CreateCategory(data);
        var categories = MenuTree.Categories(tree);
        if (id is null)
        {
            int categoryLimit = LegacyTenantEntitlements.CategoryLimit(JsonData.Object(workspace.Settings), menu.ToString(), WorkspaceData.Paid(JsonData.Object(workspace.Settings)) ? 100 : 6);
            if (categories.Count >= categoryLimit)
            {
                throw new DineFault(409, "dine.plan_limit");
            }
            replacement["sort_order"] = NextOrder(categories);
            categories.Add(replacement);
        }
        else
        {
            var category = MenuTree.Category(tree, id.Value);
            MenuTree.CheckStamp(category, expected ?? "");
            replacement["products"] = category["products"]!.DeepClone();
            replacement["sort_order"] = JsonData.Clone(category["sort_order"]);
            MenuTree.Replace(category, replacement);
            replacement = category;
        }
        Update(row, tree);
        await Task.CompletedTask;
        return replacement.DeepClone().AsObject();
    }, ct);
    public Task<JsonObject> SaveProductAsync(Guid org, Guid menu, Guid? id, JsonObject data, string? expected, CancellationToken ct, bool publishChanges = true) => MutateAsync(org, menu, async (row, tree, workspace) =>
    {
        Guid categoryId = JsonData.Id(data, "category_id");
        var category = MenuTree.Category(tree, categoryId);
        var products = JsonData.Array(category["products"]);
        bool paid = WorkspaceData.Paid(JsonData.Object(workspace.Settings));
        var replacement = MenuTree.CreateProduct(data);
        replacement["category_id"] = categoryId.ToString();
        await VerifyImageAsync(org, workspace.Id, JsonData.Text(replacement, "image_key"), ct);
        if (id is null)
        {
            int productLimit = LegacyTenantEntitlements.ProductLimit(JsonData.Object(workspace.Settings), categoryId.ToString(), paid ? 200 : 10);
            if (products.Count >= productLimit)
            {
                throw new DineFault(409, "dine.plan_limit");
            }
            replacement["sort_order"] = NextOrder(products);
            products.Add(replacement);
        }
        else
        {
            var original = MenuTree.Product(tree, id.Value);
            MenuTree.CheckStamp(original, expected ?? "");
            if (JsonData.Text(original, "category_id") != categoryId.ToString())
            {
                int productLimit = LegacyTenantEntitlements.ProductLimit(JsonData.Object(workspace.Settings), categoryId.ToString(), paid ? 200 : 10);
                if (products.Count >= productLimit)
                {
                    throw new DineFault(409, "dine.plan_limit");
                }
                var oldCategory = MenuTree.Category(tree, JsonData.Id(original, "category_id"));
                JsonData.Array(oldCategory["products"]).Remove(original);
                replacement["sort_order"] = NextOrder(products);
                replacement["id"] = id.ToString();
                replacement["created_at"] = JsonData.Clone(original["created_at"]);
                products.Add(replacement);
            }
            else
            {
                replacement["sort_order"] = JsonData.Clone(original["sort_order"]);
                MenuTree.Replace(original, replacement);
                replacement = original;
            }
        }
        Update(row, tree);
        var publication = await db.Publications.SingleOrDefaultAsync(p => p.MenuId == menu && p.OrganizationId == org, ct);
        if (publishChanges && publication?.IsPublished == true)
        {
            await PublishAsync(row, tree, workspace, publication, ct);
        }
        return replacement.DeepClone().AsObject();
    }, ct);
    public Task<JsonObject> SaveExperienceAsync(Guid org, Guid menu, JsonObject experience, string expected, CancellationToken ct) => MutateAsync(org, menu, (row, tree, workspace) => { Stamp(row, expected); var value = Experience.Validate(experience); Experience.CheckPlan(value, JsonData.Obj(tree["experience"]), WorkspaceData.Paid(JsonData.Object(workspace.Settings))); tree["experience"] = value; Update(row, tree); return Task.FromResult(new JsonObject { ["id"] = row.Id.ToString(), ["updated_at"] = JsonData.Time(row.UpdatedAt) }); }, ct);
    public Task<JsonObject> DeleteAsync(Guid org, Guid menu, string kind, Guid target, string expected, CancellationToken ct) => MutateAsync(org, menu, async (row, tree, workspace) =>
    {
        if (kind == "menu")
        {
            if (target != menu)
            {
                throw JsonData.Missing();
            }
            Stamp(row, expected);
            db.Backups.Add(Backup(row, tree, "delete"));
            db.Menus.Remove(row);
        }
        else if (kind == "category")
        {
            var category = MenuTree.Category(tree, target);
            MenuTree.CheckStamp(category, expected);
            db.Backups.Add(Backup(row, tree, "category-delete"));
            MenuTree.Categories(tree).Remove(category);
            Update(row, tree);
        }
        else if (kind == "product")
        {
            var product = MenuTree.Product(tree, target);
            MenuTree.CheckStamp(product, expected);
            db.Backups.Add(Backup(row, tree, "product-delete"));
            JsonData.Array(MenuTree.Category(tree, JsonData.Id(product, "category_id"))["products"]).Remove(product);
            Update(row, tree);
        }
        else
        {
            throw JsonData.Invalid();
        }
        await Task.CompletedTask;
        return new()
        {
            ["id"] = target.ToString()
        };
    }, ct);
    public async Task<JsonObject> DraftAsync(Guid org, Guid id, CancellationToken ct)
    {
        var row = await MenuAsync(org, id, ct);
        var tree = JsonData.Object(row.Draft);
        var publication = await db.Publications.AsNoTracking().SingleOrDefaultAsync(p => p.MenuId == id && p.OrganizationId == org, ct);
        return new()
        {
            ["is_active"] = row.IsActive,
            ["source_token"] = JsonData.Fingerprint(tree),
            ["snapshot"] = MenuTree.Snapshot(tree, false),
            ["publication"] = publication is null ? null : Publication(publication)
        };
    }
    public static JsonObject Publication(PublicationRow p) => new() { ["menu_id"] = p.MenuId.ToString(), ["is_published"] = p.IsPublished, ["is_default"] = p.IsDefault, ["published_at"] = JsonData.Time(p.PublishedAt), ["revision"] = p.Revision, ["version"] = p.Version, ["source_token"] = p.SourceToken };
    public Task<JsonObject> ChangePublicationAsync(Guid org, Guid menu, string operation, string source, int revision, CancellationToken ct) => MutateAsync(org, menu, async (row, tree, workspace) =>
    {
        var publication = await db.Publications.SingleOrDefaultAsync(p => p.MenuId == menu && p.OrganizationId == org, ct);
        if (operation == "publish" && JsonData.Fingerprint(tree) != source || (publication?.Revision ?? 0) != revision)
        {
            throw JsonData.Conflict();
        }
        if (operation == "publish")
        {
            publication ??= new()
            {
                MenuId = menu,
                RestaurantId = workspace.Id,
                OrganizationId = org
            };
            await PublishAsync(row, tree, workspace, publication, ct);
        }
        else if (operation == "unpublish")
        {
            if (publication is null || !publication.IsPublished)
            {
                throw JsonData.Conflict();
            }
            publication.IsPublished = false;
            publication.IsDefault = false;
            publication.Revision++;
        }
        else if (operation is "default" or "activate")
        {
            if (publication is null || operation == "default" && !publication.IsPublished)
            {
                throw new DineFault(409, "dine.publication_requirements");
            }
            var domain = await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == org, ct);
            var settings = JsonData.Object(workspace.Settings);
            if (domain is null || !addressPolicy.PlatformActive(domain) && !addressPolicy.CustomActive(domain, LegacyTenantEntitlements.AllowsCustomDomain(settings, domain.CustomDomain)))
            {
                throw new DineFault(409, "dine.publication_requirements");
            }
            await ClearOthersAsync(org, menu, ct);
            publication.IsPublished = true;
            publication.IsDefault = true;
            publication.Revision++;
        }
        else
        {
            throw JsonData.Invalid();
        }
        return Publication(publication!);
    }, ct);
    private async Task ClearOthersAsync(Guid org, Guid menu, CancellationToken ct)
    {
        var others = await db.Publications.Where(p => p.OrganizationId == org && p.MenuId != menu && (p.IsPublished || p.IsDefault)).ToArrayAsync(ct);
        foreach (var other in others)
        {
            other.IsPublished = false;
            other.IsDefault = false;
            other.Revision++;
        }
        await db.SaveChangesAsync(ct);
    }
    private async Task PublishAsync(MenuRow row, JsonObject tree, WorkspaceRow workspace, PublicationRow publication, CancellationToken ct)
    {
        var domain = await db.Domains.SingleOrDefaultAsync(d => d.OrganizationId == workspace.OrganizationId, ct);
        var settings = JsonData.Object(workspace.Settings);
        if (domain is null || !addressPolicy.PlatformActive(domain) && !addressPolicy.CustomActive(domain, LegacyTenantEntitlements.AllowsCustomDomain(settings, domain.CustomDomain)) || JsonData.Text(JsonData.Object(domain.PublishedBusiness), "company_name").Length == 0)
        {
            throw new DineFault(409, "dine.publication_requirements");
        }
        var snapshot = MenuTree.Snapshot(tree);
        foreach (var category in MenuTree.Categories(tree).Select(JsonData.Obj).Where(c => JsonData.Bool(c, "is_visible", true)))
        {
            foreach (var product in JsonData.Array(category["products"]).Select(JsonData.Obj).Where(p => JsonData.Bool(p, "is_visible", true)))
            {
                await VerifyImageAsync(workspace.OrganizationId, workspace.Id, JsonData.Text(product, "image_key"), ct);
            }
        }
        await ClearOthersAsync(workspace.OrganizationId, row.Id, ct);
        publication.Revision++;
        publication.Version++;
        publication.IsPublished = true;
        publication.IsDefault = true;
        publication.PublishedAt = JsonData.Now();
        publication.SourceToken = JsonData.Fingerprint(tree);
        publication.Snapshot = snapshot.ToJsonString();
        if (db.Entry(publication).State == EntityState.Detached)
        {
            db.Publications.Add(publication);
        }
        db.Versions.Add(new()
        {
            MenuId = row.Id,
            OrganizationId = row.OrganizationId,
            Version = publication.Version,
            Snapshot = publication.Snapshot
        });
    }
    public async Task VerifyImageAsync(Guid organization, Guid restaurant, string key, CancellationToken ct)
    {
        if (key.Length == 0)
        {
            return;
        }
        if (!await db.Assets.AnyAsync(asset => asset.OrganizationId == organization && asset.RestaurantId == restaurant && asset.Key == key && asset.Kind == "product" && asset.ClaimedAt == null && asset.Size > 0 && asset.Size <= 5 * 1024 * 1024, ct))
        {
            throw JsonData.Invalid();
        }
    }
    private static BackupRow Backup(MenuRow row, JsonObject tree, string reason) => new() { OrganizationId = row.OrganizationId, RestaurantId = row.RestaurantId, SourceMenu = row.Id, Name = row.Name, Reason = reason, Payload = MenuTree.Archive(tree, row.Id).ToJsonString() };
    public Task<JsonObject> BackupAsync(Guid org, Guid menu, CancellationToken ct) => MutateAsync(org, menu, (row, tree, workspace) => { return CreateBackupAsync(row, tree, ct); }, ct);
    private async Task<JsonObject> CreateBackupAsync(MenuRow row, JsonObject tree, CancellationToken ct)
    {
        await LimitOperationAsync(row.OrganizationId, "backup", ct);
        var backup = Backup(row, tree, "manual");
        db.Backups.Add(backup);
        return new()
        {
            ["id"] = backup.Id.ToString()
        };
    }
    public async Task LimitOperationAsync(Guid org, string kind, CancellationToken ct)
    {
        var since = DateTimeOffset.UtcNow.AddMinutes(-1);
        if (await db.Events.CountAsync(e => e.OrganizationId == org && e.Operation == kind && e.CreatedAt > since, ct) >= 10)
        {
            throw new DineFault(429, "rate_limit_exceeded");
        }
        db.Events.Add(new()
        {
            OrganizationId = org,
            Operation = kind
        });
    }
    public async Task<JsonObject> ImportAsync(Guid org, JsonObject archive, Guid? backupId, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var workspace = await WorkspaceAsync(org, ct, true);
        Ready(workspace);
        bool paid = WorkspaceData.Paid(JsonData.Object(workspace.Settings));
        BackupRow? backup = null;
        if (backupId is not null)
        {
            backup = await db.Backups.SingleOrDefaultAsync(b => b.OrganizationId == org && b.Id == backupId, ct) ?? throw JsonData.Missing();
            archive = JsonData.Object(backup.Payload);
        }
        else if (!paid)
        {
            throw new DineFault(409, "dine.paid_feature");
        }
        await LimitOperationAsync(org, backupId is null ? "import" : "restore", ct);
        if (await db.Menus.CountAsync(m => m.OrganizationId == org, ct) >= LegacyTenantEntitlements.MenuLimit(JsonData.Object(workspace.Settings), paid ? 50 : 1))
        {
            throw new DineFault(409, "dine.plan_limit");
        }
        var row = new MenuRow { OrganizationId = org, RestaurantId = workspace.Id };
        int categoryLimit = LegacyTenantEntitlements.MaximumCategoryLimit(JsonData.Object(workspace.Settings), paid ? 100 : 6);
        int productLimit = LegacyTenantEntitlements.MaximumImportedProductLimit(JsonData.Object(workspace.Settings), paid ? 200 : 10);
        var tree = MenuTree.FromArchive(archive, paid, row.Id, categoryLimit, productLimit);
        foreach (var p in MenuTree.Products(tree))
        {
            await VerifyImageAsync(org, workspace.Id, JsonData.Text(p, "image_key"), ct);
        }
        Experience.CheckPlan(JsonData.Obj(tree["experience"]), null, paid);
        tree["sort_order"] = (await db.Menus.Where(m => m.OrganizationId == org).Select(m => (int?)m.SortOrder).MaxAsync(ct) ?? -1) + 1;
        Update(row, tree);
        db.Menus.Add(row);
        if (backup is not null)
        {
            backup.RestoredAt = JsonData.Now();
        }
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return MenuView(row);
    }
    public async Task<JsonObject> DuplicateAsync(Guid org, Guid menu, Guid? productId, CancellationToken ct)
    {
        if (productId is not null)
        {
            return await MutateAsync(org, menu, async (row, tree, workspace) => { var product = MenuTree.Product(tree, productId.Value); var category = MenuTree.Category(tree, JsonData.Id(product, "category_id")); var products = JsonData.Array(category["products"]); var settings = JsonData.Object(workspace.Settings); int limit = LegacyTenantEntitlements.ProductLimit(settings, JsonData.Text(category, "id"), WorkspaceData.Paid(settings) ? 200 : 10); if (products.Count >= limit) { throw new DineFault(409, "dine.plan_limit"); } var data = JsonData.Pick(product, "category_id", "name", "description", "price_minor", "image_key", "ingredients", "allergens", "tags", "is_visible", "is_available", "is_featured", "option_groups"); data["name"] = CopyName(JsonData.Text(data, "name")); var copy = MenuTree.CreateProduct(data); copy["category_id"] = JsonData.Clone(product["category_id"]); copy["sort_order"] = NextOrder(products); products.Add(copy); Update(row, tree); await Task.CompletedTask; return copy; }, ct);
        }
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var ws = await WorkspaceAsync(org, ct, true);
        bool paid = WorkspaceData.Paid(JsonData.Object(ws.Settings));
        if (await db.Menus.CountAsync(m => m.OrganizationId == org, ct) >= LegacyTenantEntitlements.MenuLimit(JsonData.Object(ws.Settings), paid ? 50 : 1))
        {
            throw new DineFault(409, "dine.plan_limit");
        }
        var original = await MenuAsync(org, menu, ct);
        var result = new MenuRow { OrganizationId = org, RestaurantId = ws.Id };
        var settings = JsonData.Object(ws.Settings);
        var tree = MenuTree.FromArchive(MenuTree.Archive(JsonData.Object(original.Draft), menu), paid, result.Id,
            LegacyTenantEntitlements.CategoryLimit(settings, original.Id.ToString(), paid ? 100 : 6),
            LegacyTenantEntitlements.MaximumImportedProductLimit(settings, paid ? 200 : 10));
        tree["name"] = CopyName(original.Name);
        tree["experience"] = Experience.Validate(new());
        tree["sort_order"] = (await db.Menus.Where(m => m.OrganizationId == org).Select(m => (int?)m.SortOrder).MaxAsync(ct) ?? -1) + 1;
        Update(result, tree);
        db.Menus.Add(result);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return MenuView(result);
    }
    private static int NextOrder(JsonArray array) => array.Select(JsonData.Obj).Select(node => JsonData.Int(node, "sort_order")).DefaultIfEmpty(-1).Max() + 1;
    private static Guid CategoryInputId(JsonObject input) => input.ContainsKey("category_id") ? JsonData.Id(input, "category_id") : JsonData.Id(input, "target_category");
    private static string CopyName(string name)
    {
        const string suffix = " (kopya)";
        int length = Math.Min(name.Length, 160 - suffix.Length);
        if (length > 0 && char.IsHighSurrogate(name[length - 1]))
        {
            length--;
        }
        return name[..length] + suffix;
    }
    public Task<JsonObject> ReorderAsync(Guid org, Guid menu, JsonObject input, CancellationToken ct) => MutateAsync(org, menu, (row, tree, workspace) =>
    {
        string kind = JsonData.Text(input, "kind", JsonData.Text(input, "entity_kind"));
        JsonArray list = kind == "category" ? MenuTree.Categories(tree) : kind == "product" ? JsonData.Array(MenuTree.Category(tree, CategoryInputId(input))["products"]) : throw JsonData.Invalid();
        var ids = MenuTree.Texts(input["ids"] ?? input["ordered_ids"], 100, 36).Select(node => node!.GetValue<string>()).ToArray();
        var original = MenuTree.Texts(input["original_ids"], 100, 36).Select(node => node!.GetValue<string>()).ToArray();
        var ordered = MenuTree.Ordered(list).ToArray();
        var current = ordered.Where(node => original.Contains(JsonData.Text(node, "id"), StringComparer.Ordinal)).Select(node => JsonData.Text(node, "id")).ToArray();
        if (ids.Length < 1 || ids.Distinct().Count() != ids.Length || original.Length != ids.Length || !original.SequenceEqual(current) || !ids.Order().SequenceEqual(current.Order()))
        {
            throw JsonData.Conflict();
        }
        for (int i = 0; i < ordered.Length; i++)
        {
            if (JsonData.Int(ordered[i], "sort_order") != i)
            {
                ordered[i]["sort_order"] = i;
                ordered[i]["updated_at"] = JsonData.Time(JsonData.Now(JsonData.Stamp(ordered[i], "updated_at")));
            }
        }
        var slots = ordered.Where(node => original.Contains(JsonData.Text(node, "id"), StringComparer.Ordinal)).Select(node => JsonData.Int(node, "sort_order")).ToArray();
        foreach (var node in ordered.Where(node => ids.Contains(JsonData.Text(node, "id"), StringComparer.Ordinal)))
        {
            node["sort_order"] = slots[Array.IndexOf(ids, JsonData.Text(node, "id"))];
            node["updated_at"] = JsonData.Time(JsonData.Now(JsonData.Stamp(node, "updated_at")));
        }
        Update(row, tree);
        return Task.FromResult(new JsonObject { ["count"] = ids.Length });
    }, ct);
    public Task<JsonObject> BulkAsync(Guid org, Guid menu, JsonObject input, CancellationToken ct) => MutateAsync(org, menu, (row, tree, workspace) =>
    {
        var ids = MenuTree.Texts(input["ids"] ?? input["product_ids"], 100, 36).Select(node => node!.GetValue<string>()).ToArray();
        if (ids.Length < 1 || ids.Distinct().Count() != ids.Length)
        {
            throw JsonData.Invalid();
        }
        string mode = JsonData.Text(input, "price_mode", "none");
        int value = JsonData.Int(input, "price_value");
        if (mode is not ("none" or "set" or "percent") || mode == "none" && !input.ContainsKey("visible") || mode == "set" && value is < 0 or > 999999999 || mode == "percent" && value is < -10000 or > 100000)
        {
            throw JsonData.Invalid();
        }
        foreach (string id in ids)
        {
            if (!Guid.TryParseExact(id, "D", out var target))
            {
                throw JsonData.Invalid();
            }
            var p = MenuTree.Product(tree, target);
            if (mode != "none")
            {
                long price = mode == "set" ? value : ((long)JsonData.Int(p, "price_minor") * (10000 + value) + 5000) / 10000;
                if (price < 0 || price > 999999999)
                {
                    throw JsonData.Invalid();
                }
                p["price_minor"] = (int)price;
            }
            if (input.ContainsKey("visible"))
            {
                p["is_visible"] = JsonData.Bool(input, "visible");
            }
            p["updated_at"] = JsonData.Time(JsonData.Now(JsonData.Stamp(p, "updated_at")));
        }
        Update(row, tree);
        return Task.FromResult(new JsonObject { ["count"] = ids.Length });
    }, ct);
    public Task<JsonObject> ShiftAsync(Guid org, Guid menu, JsonObject input, CancellationToken ct) => MutateAsync(org, menu, (row, tree, workspace) =>
    {
        string kind = JsonData.Text(input, "kind", JsonData.Text(input, "entity_kind")), direction = JsonData.Text(input, "direction");
        if (direction is not ("up" or "down" or "first" or "last"))
        {
            throw JsonData.Invalid();
        }
        var list = kind == "category" ? MenuTree.Categories(tree) : kind == "product" ? JsonData.Array(MenuTree.Category(tree, CategoryInputId(input))["products"]) : throw JsonData.Invalid();
        var ordered = MenuTree.Ordered(list).ToArray();
        string target = JsonData.Text(input, "id", JsonData.Text(input, "target_id"));
        int index = Array.FindIndex(ordered, node => JsonData.Text(node, "id") == target), next = direction == "first" ? 0 : direction == "last" ? ordered.Length - 1 : index + (direction == "up" ? -1 : 1);
        if (index < 0)
        {
            throw JsonData.Missing();
        }
        if (next >= 0 && next < ordered.Length)
        {
            var moved = ordered[index];
            var reorder = ordered.ToList();
            reorder.RemoveAt(index);
            reorder.Insert(next, moved);
            ordered = reorder.ToArray();
            for (int i = 0; i < ordered.Length; i++)
            {
                if (JsonData.Int(ordered[i], "sort_order") != i)
                {
                    ordered[i]["sort_order"] = i;
                    ordered[i]["updated_at"] = JsonData.Time(JsonData.Now(JsonData.Stamp(ordered[i], "updated_at")));
                }
            }
            Update(row, tree);
        }
        return Task.FromResult(new JsonObject { ["id"] = target });
    }, ct);
}
