using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
namespace Huzstudio.Dine;

public static class MenuTree
{
    private static readonly string[] ProductTags = ["vegan", "vegetarian", "spicy", "gluten_free"];
    public static JsonObject CreateMenu(JsonObject data)
    {
        if (data.Any(row => row.Value is null))
        {
            throw JsonData.Invalid();
        }
        JsonData.Keys(data, "name", "description", "currency", "is_active", "sort_order", "experience");
        string currency = JsonData.Text(data, "currency", "TRY");
        if (!Regex.IsMatch(currency, "^[A-Z]{3}$", RegexOptions.CultureInvariant))
        {
            throw JsonData.Invalid();
        }
        int order = JsonData.Int(data, "sort_order");
        if (order < 0)
        {
            throw JsonData.Invalid();
        }
        return new()
        {
            ["name"] = JsonData.Name(data),
            ["description"] = JsonData.Limited(data, "description"),
            ["currency"] = currency,
            ["is_active"] = JsonData.Bool(data, "is_active", true),
            ["sort_order"] = order,
            ["experience"] = Experience.Validate(data["experience"] as JsonObject ?? new()),
            ["categories"] = new JsonArray()
        };
    }
    public static JsonObject CreateCategory(JsonObject data)
    {
        if (data.Any(row => row.Value is null))
        {
            throw JsonData.Invalid();
        }
        JsonData.Keys(data, "name", "description", "is_visible", "sort_order");
        int order = JsonData.Int(data, "sort_order");
        if (order < 0)
        {
            throw JsonData.Invalid();
        }
        return NewNode(new()
        {
            ["name"] = JsonData.Name(data),
            ["description"] = JsonData.Limited(data, "description"),
            ["is_visible"] = JsonData.Bool(data, "is_visible", true),
            ["sort_order"] = order,
            ["products"] = new JsonArray()
        });
    }
    public static JsonObject CreateProduct(JsonObject data)
    {
        if (data.Any(row => row.Value is null))
        {
            throw JsonData.Invalid();
        }
        JsonData.Keys(data, "category_id", "name", "description", "price_minor", "image_key", "ingredients", "allergens", "tags", "is_visible", "is_available", "is_featured", "sort_order", "option_groups");
        int order = JsonData.Int(data, "sort_order");
        if (order < 0)
        {
            throw JsonData.Invalid();
        }
        string image = JsonData.Limited(data, "image_key", 300);
        var result = NewNode(new()
        {
            ["name"] = JsonData.Name(data),
            ["description"] = JsonData.Limited(data, "description"),
            ["price_minor"] = Price(data),
            ["image_key"] = image,
            ["ingredients"] = JsonData.Limited(data, "ingredients"),
            ["is_visible"] = JsonData.Bool(data, "is_visible", true),
            ["is_available"] = JsonData.Bool(data, "is_available", true),
            ["is_featured"] = JsonData.Bool(data, "is_featured"),
            ["sort_order"] = order
        });
        result["allergens"] = Texts(data["allergens"], 30, 80);
        var tags = Texts(data["tags"], 4, 30);
        if (tags.Any(item => !ProductTags.Contains(item!.GetValue<string>(), StringComparer.Ordinal)))
        {
            throw JsonData.Invalid();
        }
        result["tags"] = tags;
        var groups = data.ContainsKey("option_groups") ? JsonData.Array(data["option_groups"]) : new();
        if (groups.Count > 20)
        {
            throw JsonData.Invalid();
        }
        result["option_groups"] = new JsonArray(groups.Select((node, index) => { var group = CreateGroup(JsonData.Obj(node)); group["sort_order"] = index; return (JsonNode)group; }).ToArray());
        return result;
    }
    public static int Price(JsonObject data, string key = "price_minor")
    {
        int price = JsonData.Int(data, key);
        if (price is < 0 or > 999999999)
        {
            throw JsonData.Invalid();
        }
        return price;
    }
    public static JsonArray Texts(JsonNode? node, int count, int length)
    {
        var values = node is null ? new JsonArray() : JsonData.Array(node);
        if (values.Count > count)
        {
            throw JsonData.Invalid();
        }
        var result = new JsonArray();
        foreach (var value in values)
        {
            if (value is null || value.GetValueKind() != System.Text.Json.JsonValueKind.String)
            {
                throw JsonData.Invalid();
            }
            string text = value.GetValue<string>().Trim();
            if (text.Length < 1 || text.Length > length)
            {
                throw JsonData.Invalid();
            }
            result.Add(text);
        }
        return result;
    }
    public static JsonObject CreateGroup(JsonObject data)
    {
        if (data.Any(row => row.Value is null))
        {
            throw JsonData.Invalid();
        }
        JsonData.Keys(data, "name", "kind", "min_selections", "max_selections", "sort_order", "options", "id");
        string kind = JsonData.Text(data, "kind");
        int min = JsonData.Int(data, "min_selections"), max = JsonData.Int(data, "max_selections", 1);
        var options = JsonData.Array(data["options"]);
        if (kind is not ("portion" or "addon") || min < 0 || max < 1 || max > 30 || min > max || options.Count < 1 || options.Count > 30 || min > options.Count || kind == "portion" && max != 1)
        {
            throw JsonData.Invalid();
        }
        var group = NewNode(new()
        {
            ["name"] = JsonData.Name(data),
            ["kind"] = kind,
            ["min_selections"] = min,
            ["max_selections"] = max,
            ["sort_order"] = JsonData.Int(data, "sort_order")
        });
        group["options"] = new JsonArray(options.Select((node, index) => { var option = JsonData.Obj(node); JsonData.Keys(option, "id", "name", "price_minor", "is_available", "sort_order"); return (JsonNode)NewNode(new() { ["name"] = JsonData.Name(option), ["price_minor"] = Price(option), ["is_available"] = JsonData.Bool(option, "is_available", true), ["sort_order"] = index }); }).ToArray());
        return group;
    }
    public static JsonObject NewNode(JsonObject node)
    {
        node["id"] = Guid.NewGuid().ToString();
        node["created_at"] = JsonData.Time(JsonData.Now());
        node["updated_at"] = JsonData.Clone(node["created_at"]);
        return node;
    }
    public static JsonArray Categories(JsonObject tree) => JsonData.Array(tree["categories"]);
    public static IEnumerable<JsonObject> Products(JsonObject tree) => Categories(tree).SelectMany(node => JsonData.Array(JsonData.Obj(node)["products"])).Select(JsonData.Obj);
    public static JsonObject Category(JsonObject tree, Guid id) => Categories(tree).Select(JsonData.Obj).SingleOrDefault(node => JsonData.Text(node, "id") == id.ToString()) ?? throw JsonData.Missing();
    public static JsonObject Product(JsonObject tree, Guid id)
    {
        var match = Categories(tree).Select(JsonData.Obj).SelectMany(category =>
            JsonData.Array(category["products"]).Select(node => (Category: category, Product: JsonData.Obj(node))))
            .SingleOrDefault(item => JsonData.Text(item.Product, "id") == id.ToString());
        if (match.Product is null)
        {
            throw JsonData.Missing();
        }
        // Imported snapshots can omit this redundant foreign key. The enclosing
        // category is authoritative for both reads and subsequent mutations.
        match.Product["category_id"] = JsonData.Text(match.Category, "id");
        return match.Product;
    }
    public static void CheckStamp(JsonObject node, string expected)
    {
        if (!DateTimeOffset.TryParse(expected, out var stamp) || stamp != JsonData.Stamp(node, "updated_at"))
        {
            throw JsonData.Conflict();
        }
    }
    public static void Replace(JsonObject target, JsonObject replacement)
    {
        foreach (var pair in replacement.Where(pair => pair.Key is not ("id" or "created_at" or "updated_at")).ToArray())
        {
            target[pair.Key] = JsonData.Clone(pair.Value);
        }
        target["updated_at"] = JsonData.Time(JsonData.Now(JsonData.Stamp(target, "updated_at")));
    }
    public static JsonObject Snapshot(JsonObject tree, bool validate = true)
    {
        if (validate && !JsonData.Bool(tree, "is_active"))
        {
            throw new DineFault(409, "dine.publication_requirements");
        }
        var snapshot = JsonData.Pick(tree, "name", "description", "currency", "experience");
        snapshot["schema_version"] = 1;
        var categories = new JsonArray();
        int count = 0;
        foreach (var category in Ordered(Categories(tree)).Where(item => JsonData.Bool(item, "is_visible", true)))
        {
            var next = JsonData.Pick(category, "id", "name", "description");
            var products = new JsonArray();
            foreach (var product in Ordered(JsonData.Array(category["products"])).Where(item => JsonData.Bool(item, "is_visible", true)))
            {
                var output = JsonData.Pick(product, "id", "name", "description", "price_minor", "image_key", "ingredients", "allergens", "tags", "is_available", "is_featured");
                var groups = new JsonArray();
                foreach (var group in Ordered(JsonData.Array(product["option_groups"])))
                {
                    var options = Ordered(JsonData.Array(group["options"])).ToArray();
                    if (validate && JsonData.Bool(product, "is_available", true) && options.Count(option => JsonData.Bool(option, "is_available", true)) < JsonData.Int(group, "min_selections"))
                    {
                        throw new DineFault(409, "dine.publication_requirements");
                    }
                    var publicGroup = JsonData.Pick(group, "id", "name", "kind", "min_selections", "max_selections");
                    publicGroup["options"] = new JsonArray(options.Select(option => (JsonNode)JsonData.Pick(option, "id", "name", "price_minor", "is_available")).ToArray());
                    groups.Add(publicGroup);
                }
                output["option_groups"] = groups;
                products.Add(output);
                count++;
            }
            next["products"] = products;
            categories.Add(next);
        }
        if (validate && count == 0)
        {
            throw new DineFault(409, "dine.publication_requirements");
        }
        snapshot["categories"] = categories;
        return snapshot;
    }
    public static IEnumerable<JsonObject> Ordered(JsonArray array) => array.Select(JsonData.Obj).OrderBy(item => JsonData.Int(item, "sort_order")).ThenBy(item => JsonData.Text(item, "id"), StringComparer.Ordinal);
    public static JsonObject Archive(JsonObject tree, Guid id)
    {
        var menu = JsonData.Pick(tree, "name", "description", "currency", "experience");
        menu["id"] = id.ToString();
        var categories = new JsonArray();
        foreach (var category in Ordered(Categories(tree)))
        {
            var output = JsonData.Pick(category, "id", "name", "description", "is_visible");
            output["products"] = new JsonArray(Ordered(JsonData.Array(category["products"])).Select(product => { var p = JsonData.Pick(product, "id", "name", "description", "price_minor", "image_key", "ingredients", "allergens", "tags", "is_visible", "is_available", "is_featured"); p["option_groups"] = new JsonArray(Ordered(JsonData.Array(product["option_groups"])).Select(g => { var group = JsonData.Pick(g, "id", "name", "kind", "min_selections", "max_selections"); group["options"] = new JsonArray(Ordered(JsonData.Array(g["options"])).Select(option => (JsonNode)JsonData.Pick(option, "id", "name", "price_minor", "is_available")).ToArray()); return (JsonNode)group; }).ToArray()); return (JsonNode)p; }).ToArray());
            categories.Add(output);
        }
        return new()
        {
            ["format"] = 1,
            ["menu"] = menu,
            ["categories"] = categories
        };
    }
    public static JsonObject FromArchive(JsonObject archive, bool paid, Guid? newMenuId = null, int? categoryLimit = null, int? productLimit = null)
    {
        JsonData.Keys(archive, "format", "menu", "categories");
        if (JsonData.Int(archive, "format") != 1)
        {
            throw JsonData.Invalid();
        }
        var menu = JsonData.Obj(archive["menu"]).DeepClone().AsObject();
        menu.Remove("id");
        menu["is_active"] = false;
        var tree = CreateMenu(menu);
        var categories = JsonData.Array(archive["categories"]);
        if (categories.Count > (categoryLimit ?? (paid ? 100 : 6)))
        {
            throw new DineFault(409, "dine.plan_limit");
        }
        var ids = new Dictionary<string, string>();
        string oldMenuId = JsonData.Text(JsonData.Obj(archive["menu"]), "id");
        if (oldMenuId.Length > 0 && newMenuId is not null)
        {
            if (!Guid.TryParseExact(oldMenuId, "D", out _))
            {
                throw JsonData.Invalid();
            }
            ids.Add(oldMenuId, newMenuId.Value.ToString());
        }
        int products = 0;
        foreach (var node in categories)
        {
            var source = JsonData.Obj(node);
            var category = CreateCategory(JsonData.Pick(source, "name", "description", "is_visible"));
            MapId(source, category, ids);
            category["sort_order"] = Categories(tree).Count;
            Categories(tree).Add(category);
            var list = JsonData.Array(source["products"]);
            if (list.Count > (productLimit ?? (paid ? 200 : 10)))
            {
                throw new DineFault(409, "dine.plan_limit");
            }
            foreach (var item in list)
            {
                var old = JsonData.Obj(item);
                var data = JsonData.Pick(old, "name", "description", "price_minor", "image_key", "ingredients", "allergens", "tags", "is_visible", "is_available", "is_featured", "option_groups");
                var p = CreateProduct(data);
                p["category_id"] = JsonData.Text(category, "id");
                p["sort_order"] = JsonData.Array(category["products"]).Count;
                MapId(old, p, ids);
                if (old["option_groups"] is JsonArray oldGroups)
                {
                    var newGroups = JsonData.Array(p["option_groups"]);
                    for (int g = 0; g < oldGroups.Count; g++)
                    {
                        var oldGroup = JsonData.Obj(oldGroups[g]);
                        var newGroup = JsonData.Obj(newGroups[g]);
                        MapId(oldGroup, newGroup, ids);
                        var oldOptions = JsonData.Array(oldGroup["options"]);
                        var newOptions = JsonData.Array(newGroup["options"]);
                        for (int o = 0; o < oldOptions.Count; o++)
                        {
                            MapId(JsonData.Obj(oldOptions[o]), JsonData.Obj(newOptions[o]), ids);
                        }
                    }
                }
                JsonData.Array(category["products"]).Add(p);
                products++;
            }
        }
        if (products > 2000)
        {
            throw JsonData.Invalid();
        }
        var experience = JsonData.Obj(tree["experience"]);
        if (experience["translations"] is JsonObject translations)
        {
            foreach (var language in translations.ToArray())
            {
                var translated = new JsonObject();
                foreach (var row in JsonData.Obj(language.Value))
                {
                    if (ids.TryGetValue(row.Key, out string? mapped))
                    {
                        translated[mapped] = JsonData.Clone(row.Value);
                    }
                }
                translations[language.Key] = translated;
            }
        }
        if (experience["campaigns"] is JsonArray campaigns)
        {
            for (int i = campaigns.Count - 1; i >= 0; i--)
            {
                var campaign = JsonData.Obj(campaigns[i]);
                if (ids.TryGetValue(JsonData.Text(campaign, "product_id"), out string? mapped))
                {
                    campaign["product_id"] = mapped;
                }
                else
                {
                    campaigns.RemoveAt(i);
                }
            }
        }
        return tree;
    }
    private static void MapId(JsonObject source, JsonObject target, Dictionary<string, string> map)
    {
        string old = JsonData.Text(source, "id");
        if (old.Length > 0)
        {
            if (!Guid.TryParseExact(old, "D", out _) || !map.TryAdd(old, JsonData.Text(target, "id")))
            {
                throw JsonData.Invalid();
            }
        }
    }
}
