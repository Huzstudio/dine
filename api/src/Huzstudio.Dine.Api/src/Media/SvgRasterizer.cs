using System.Text;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;
using SkiaSharp;
using Svg.Skia;
namespace Huzstudio.Dine;

public static class SvgRasterizer
{
    private static readonly HashSet<string> Tags = ["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "defs", "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "title", "desc", "use", "symbol", "style"];
    private static readonly HashSet<string> Attributes = ["xmlns", "xmlns:xlink", "viewBox", "width", "height", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "d", "points", "id", "class", "fill", "fill-rule", "fill-opacity", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "stroke-dasharray", "stroke-dashoffset", "stroke-opacity", "opacity", "transform", "clip-path", "clip-rule", "mask", "offset", "stop-color", "stop-opacity", "gradientUnits", "gradientTransform", "spreadMethod", "fx", "fy", "fr", "patternUnits", "patternContentUnits", "patternTransform", "preserveAspectRatio", "href", "xlink:href", "style"];
    public static string Sanitize(byte[] bytes)
    {
        if (bytes.Length > 2 * 1024 * 1024)
        {
            throw JsonData.Invalid();
        }
        try
        {
            var settings = new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit, XmlResolver = null, MaxCharactersInDocument = 2 * 1024 * 1024, IgnoreComments = true, IgnoreProcessingInstructions = true };
            using var input = new MemoryStream(bytes, false);
            using var reader = XmlReader.Create(input, settings);
            var doc = XDocument.Load(reader, LoadOptions.None);
            var root = doc.Root;
            if (root is null || root.Name.LocalName != "svg" || root.Name.NamespaceName != "http://www.w3.org/2000/svg" || root.Descendants().Take(10001).Count() > 10000)
            {
                throw JsonData.Invalid();
            }
            foreach (var element in root.DescendantsAndSelf().ToArray())
            {
                if (!Tags.Contains(element.Name.LocalName) || element.Name.Namespace != root.Name.Namespace)
                {
                    element.Remove();
                    continue;
                }
                if (element.Ancestors().Take(33).Count() > 32)
                {
                    throw JsonData.Invalid();
                }
                if (element.Name.LocalName == "style" && Regex.IsMatch(element.Value, @"\\|url\(|@import|javascript:|expression\s*\(", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant))
                {
                    element.Remove();
                    continue;
                }
                foreach (var attribute in element.Attributes().ToArray())
                {
                    string name = attribute.IsNamespaceDeclaration ? attribute.Name.ToString() : attribute.Name.NamespaceName == "http://www.w3.org/1999/xlink" ? "xlink:" + attribute.Name.LocalName : attribute.Name.LocalName;
                    string value = attribute.Value;
                    if (!Attributes.Contains(name) || Regex.IsMatch(value, @"\\|javascript:|data:|expression\s*\(|@import|url\(\s*['"" ]?(?!#)", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant) || name is "href" or "xlink:href" && !value.StartsWith('#'))
                    {
                        attribute.Remove();
                    }
                }
            }
            var ids = root.DescendantsAndSelf().Where(element => element.Attribute("id") is not null).ToDictionary(element => element.Attribute("id")!.Value, StringComparer.Ordinal);
            foreach (var use in root.Descendants().Where(element => element.Name.LocalName == "use"))
            {
                var visited = new HashSet<string>();
                CheckUse(use, ids, visited, 0);
            }
            return root.ToString(SaveOptions.DisableFormatting);
        }
        catch (XmlException) { throw JsonData.Invalid(); }
        catch (ArgumentException) { throw JsonData.Invalid(); }
    }
    private static void CheckUse(XElement element, Dictionary<string, XElement> ids, HashSet<string> visited, int depth)
    {
        if (depth > 32)
        {
            throw JsonData.Invalid();
        }
        foreach (var use in element.DescendantsAndSelf().Where(node => node.Name.LocalName == "use"))
        {
            string? reference = use.Attributes().FirstOrDefault(a => a.Name.LocalName == "href")?.Value;
            if (reference is null || !reference.StartsWith('#'))
            {
                continue;
            }
            string id = reference[1..];
            if (!visited.Add(id))
            {
                throw JsonData.Invalid();
            }
            if (ids.TryGetValue(id, out var target))
            {
                CheckUse(target, ids, visited, depth + 1);
            }
            visited.Remove(id);
        }
    }
    public static byte[] Rasterize(byte[] bytes)
    {
        string sanitized = Sanitize(bytes);
        using var svg = new SKSvg();
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes(sanitized));
        var picture = svg.Load(stream);
        if (picture is null || picture.CullRect.Width <= 0 || picture.CullRect.Height <= 0 || !float.IsFinite(picture.CullRect.Width) || !float.IsFinite(picture.CullRect.Height))
        {
            throw JsonData.Invalid();
        }
        float scale = Math.Min(1f, 1200f / Math.Max(picture.CullRect.Width, picture.CullRect.Height));
        int width = Math.Max(1, (int)Math.Ceiling(picture.CullRect.Width * scale)), height = Math.Max(1, (int)Math.Ceiling(picture.CullRect.Height * scale));
        using var bitmap = new SKBitmap(width, height, SKColorType.Rgba8888, SKAlphaType.Premul);
        using (var canvas = new SKCanvas(bitmap))
        {
            canvas.Clear(SKColors.Transparent);
            canvas.Scale(scale);
            canvas.Translate(-picture.CullRect.Left, -picture.CullRect.Top);
            canvas.DrawPicture(picture);
        }
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(SKEncodedImageFormat.Webp, 80);
        return data.ToArray();
    }
}
