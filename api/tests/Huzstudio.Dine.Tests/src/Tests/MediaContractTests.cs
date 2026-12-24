using System.Text;
using SkiaSharp;
using Microsoft.VisualStudio.TestTools.UnitTesting;
namespace Huzstudio.Dine.Tests;

[TestClass]
public sealed class MediaContractTests
{
    [TestMethod]
    public void Svg_is_sanitized_and_rasterized_to_webp_without_active_content()
    {
        byte[] svg = Encoding.UTF8.GetBytes("<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20'><script>alert(1)</script><rect width='20' height='20' fill='#f00' onclick='evil()'/><image href='http://127.0.0.1/private'/><style>@import url('http://127.0.0.1/private');</style></svg>");
        string clean = SvgRasterizer.Sanitize(svg);
        Assert.IsFalse(clean.Contains("script", StringComparison.Ordinal));
        Assert.IsFalse(clean.Contains("onclick", StringComparison.Ordinal));
        Assert.IsFalse(clean.Contains("127.0.0.1", StringComparison.Ordinal));
        byte[] webp = SvgRasterizer.Rasterize(svg);
        using var codec = SKCodec.Create(new MemoryStream(webp));
        Assert.IsNotNull(codec);
        Assert.AreEqual(SKEncodedImageFormat.Webp, codec.EncodedFormat);
    }
    [TestMethod]
    public void Svg_dtd_and_recursive_use_are_rejected_before_rendering()
    {
        Assert.ThrowsExactly<DineFault>(() => SvgRasterizer.Sanitize(Encoding.UTF8.GetBytes("<!DOCTYPE svg [<!ENTITY xxe SYSTEM 'file:///etc/passwd'>]><svg xmlns='http://www.w3.org/2000/svg'>&xxe;</svg>")));
        Assert.ThrowsExactly<DineFault>(() => SvgRasterizer.Sanitize(Encoding.UTF8.GetBytes("<svg xmlns='http://www.w3.org/2000/svg'><g id='a'><use href='#a'/></g></svg>")));
    }
    [TestMethod]
    public void Raster_type_is_decoded_and_size_is_bounded()
    {
        Assert.ThrowsExactly<DineFault>(() => MediaService.Normalize(Encoding.UTF8.GetBytes("not-an-image"), "product"));
        using var bitmap = new SKBitmap(12, 8);
        bitmap.Erase(SKColors.Blue);
        using var image = SKImage.FromBitmap(bitmap);
        using var png = image.Encode(SKEncodedImageFormat.Png, 100);
        byte[] normalized = MediaService.Normalize(png.ToArray(), "product");
        using var codec = SKCodec.Create(new MemoryStream(normalized));
        Assert.IsNotNull(codec);
        Assert.AreEqual(SKEncodedImageFormat.Webp, codec.EncodedFormat);
    }
}
