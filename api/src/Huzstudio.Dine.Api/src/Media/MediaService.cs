using System.Net;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.EntityFrameworkCore;
using SkiaSharp;
namespace Huzstudio.Dine;

public sealed class MediaService(DineDbContext db, MenuService menus, IConfiguration config, PublicService publicData)
{
    private static readonly SemaphoreSlim DecodeGate = new(1, 1);
    private AmazonS3Client Client()
    {
        string endpoint = config["R2:Endpoint"] ?? "", key = config["R2:AccessKeyId"] ?? "", secret = config["R2:SecretAccessKey"] ?? "", bucket = config["R2:Bucket"] ?? "";
        if (!Regex.IsMatch(endpoint, "^https://[a-f0-9]{32}\\.r2\\.cloudflarestorage\\.com/?$", RegexOptions.CultureInvariant) || key.Length == 0 || secret.Length == 0 || bucket.Length == 0)
        {
            throw new DineFault(503, "dine.media_unconfigured");
        }
        return new(new BasicAWSCredentials(key, secret), new AmazonS3Config
        {
            ServiceURL = endpoint,
            ForcePathStyle = true,
            AuthenticationRegion = "auto",
            DisableLogging = true,
            LogResponse = false,
            LogMetrics = false,
            MaxErrorRetry = 0,
            Timeout = TimeSpan.FromSeconds(10),
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED
        });
    }
    public static byte[] Normalize(byte[] bytes, string kind)
    {
        if (kind is not ("logo" or "cover" or "product") || bytes.Length < 1 || bytes.Length > 5 * 1024 * 1024)
        {
            throw JsonData.Invalid();
        }
        using var data = SKData.CreateCopy(bytes);
        using var codec = SKCodec.Create(data);
        if (codec is null || codec.Info.Width < 1 || codec.Info.Height < 1 || (long)codec.Info.Width * codec.Info.Height > 40_000_000 || codec.FrameCount > 1 || codec.EncodedFormat is not (SKEncodedImageFormat.Png or SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Webp))
        {
            throw JsonData.Invalid();
        }
        using var original = SKBitmap.Decode(codec);
        if (original is null)
        {
            throw JsonData.Invalid();
        }
        using var oriented = Orient(original, codec.EncodedOrigin);
        int max = kind == "logo" ? 1200 : 2400;
        float ratio = Math.Min(1f, (float)max / Math.Max(oriented.Width, oriented.Height));
        using var resized = ratio < 1 ? oriented.Resize(new SKImageInfo(Math.Max(1, (int)Math.Round(oriented.Width * ratio)), Math.Max(1, (int)Math.Round(oriented.Height * ratio))), new SKSamplingOptions(SKFilterMode.Linear, SKMipmapMode.Linear)) : oriented.Copy();
        if (resized is null)
        {
            throw JsonData.Invalid();
        }
        using var image = SKImage.FromBitmap(resized);
        using var encoded = image.Encode(SKEncodedImageFormat.Webp, 80);
        return encoded?.ToArray() ?? throw JsonData.Invalid();
    }
    private static SKBitmap Orient(SKBitmap original, SKEncodedOrigin origin)
    {
        bool swapped = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var target = new SKBitmap(swapped ? original.Height : original.Width, swapped ? original.Width : original.Height, SKColorType.Rgba8888, SKAlphaType.Premul);
        using var canvas = new SKCanvas(target);
        switch (origin)
        {
            case SKEncodedOrigin.TopRight:
                canvas.Translate(target.Width, 0);
                canvas.Scale(-1, 1);
                break;
            case SKEncodedOrigin.BottomRight:
                canvas.Translate(target.Width, target.Height);
                canvas.RotateDegrees(180);
                break;
            case SKEncodedOrigin.BottomLeft:
                canvas.Translate(0, target.Height);
                canvas.Scale(1, -1);
                break;
            case SKEncodedOrigin.LeftTop:
                canvas.RotateDegrees(90);
                canvas.Scale(1, -1);
                break;
            case SKEncodedOrigin.RightTop:
                canvas.Translate(target.Width, 0);
                canvas.RotateDegrees(90);
                break;
            case SKEncodedOrigin.RightBottom:
                canvas.Translate(target.Width, target.Height);
                canvas.RotateDegrees(90);
                canvas.Scale(-1, 1);
                break;
            case SKEncodedOrigin.LeftBottom:
                canvas.Translate(0, target.Height);
                canvas.RotateDegrees(-90);
                break;
        }
        canvas.DrawBitmap(original, 0, 0, new SKSamplingOptions(SKFilterMode.Nearest));
        return target;
    }
    public async Task<JsonObject> UploadAsync(Guid org, JsonObject input, CancellationToken ct)
    {
        JsonData.Keys(input, "kind", "base64", "content_type");
        string kind = JsonData.Text(input, "kind");
        string encoded = JsonData.Text(input, "base64");
        if (encoded.Length > 7 * 1024 * 1024)
        {
            throw JsonData.Invalid();
        }
        byte[] bytes;
        try
        {
            bytes = Convert.FromBase64String(encoded);
        }
        catch (FormatException) { throw JsonData.Invalid(); }
        bool svg = JsonData.Text(input, "content_type") == "image/svg+xml";
        if (svg && kind != "logo")
        {
            throw JsonData.Invalid();
        }
        byte[] normalized;
        if (!await DecodeGate.WaitAsync(0, ct))
        {
            throw new DineFault(429, "rate_limit_exceeded");
        }
        try
        {
            normalized = svg ? SvgRasterizer.Rasterize(bytes) : Normalize(bytes, kind);
        }
        finally { DecodeGate.Release(); }
        var ws = await menus.WorkspaceAsync(org, ct);
        string key = $"dine/{(kind == "product" ? ws.Id : org)}/{kind}/{Guid.NewGuid()}.webp";
        using var client = Client();
        // A durable unavailable upload intent precedes the remote write. Failed or
        // interrupted uploads remain indexed for later grace-period cleanup.
        var asset = new AssetRow { OrganizationId = org, RestaurantId = ws.Id, Kind = kind, Key = key, Size = normalized.Length, ClaimedAt = DateTimeOffset.UtcNow };
        db.Assets.Add(asset);
        await db.SaveChangesAsync(ct);
        await using var body = new MemoryStream(normalized, false);
        try
        {
            await client.PutObjectAsync(new PutObjectRequest { BucketName = config["R2:Bucket"], Key = key, InputStream = body, ContentType = "image/webp", UseChunkEncoding = false, DisablePayloadSigning = true, AutoCloseStream = false }, ct);
        }
        catch (AmazonS3Exception) { throw new DineFault(503, "dine.media_unavailable"); }
        asset.ClaimedAt = null;
        await db.SaveChangesAsync(ct);
        return new()
        {
            ["key"] = key,
            ["url"] = "/dine/v1/organizations/" + org + "/assets/preview?key=" + Uri.EscapeDataString(key)
        };
    }
    public async Task<AssetRow> OwnedAsync(Guid org, string key, CancellationToken ct) => await db.Assets.AsNoTracking().SingleOrDefaultAsync(a => a.OrganizationId == org && a.Key == key && a.ClaimedAt == null, ct) ?? throw JsonData.Missing();
    public async Task<byte[]> ReadAsync(Guid org, string key, bool publicly, CancellationToken ct)
    {
        if (publicly && !await publicData.ReferencesAsync(org, key, ct))
        {
            throw JsonData.Missing();
        }
        var asset = await OwnedAsync(org, key, ct);
        using var client = Client();
        try
        {
            using var response = await client.GetObjectAsync(new GetObjectRequest { BucketName = config["R2:Bucket"], Key = asset.Key }, ct);
            if (response.ContentLength < 1 || response.ContentLength > 5 * 1024 * 1024)
            {
                throw new DineFault(503, "dine.media_unavailable");
            }
            await using var output = new MemoryStream();
            var buffer = new byte[81920];
            int read;
            while ((read = await response.ResponseStream.ReadAsync(buffer, ct)) > 0)
            {
                if (output.Length + read > 5 * 1024 * 1024)
                {
                    throw new DineFault(503, "dine.media_unavailable");
                }
                await output.WriteAsync(buffer.AsMemory(0, read), ct);
            }
            return output.ToArray();
        }
        catch (AmazonS3Exception error) when (error.StatusCode == HttpStatusCode.NotFound) { throw JsonData.Missing(); }
        catch (AmazonS3Exception) { throw new DineFault(503, "dine.media_unavailable"); }
    }
    public async Task<JsonArray> UnusedAsync(Guid org, CancellationToken ct)
    {
        _ = await menus.WorkspaceAsync(org, ct);
        // Fixed resource queries keep selection bounded while considering every current,
        // historical, and backup reference, including organizations with many assets.
        var assets = await db.Assets.FromSqlInterpolated($"""
            SELECT a.* FROM "Assets" a WHERE a."OrganizationId"={org} AND a."CreatedAt"<{DateTimeOffset.UtcNow.AddDays(-7)}
            AND NOT EXISTS (SELECT 1 FROM "Workspaces" w WHERE w."OrganizationId"=a."OrganizationId" AND strpos(w."Settings"::text,a."Key")>0)
            AND NOT EXISTS (SELECT 1 FROM "Menus" m WHERE m."OrganizationId"=a."OrganizationId" AND strpos(m."Draft"::text,a."Key")>0)
            AND NOT EXISTS (SELECT 1 FROM "Versions" v WHERE v."OrganizationId"=a."OrganizationId" AND strpos(v."Snapshot"::text,a."Key")>0)
            AND NOT EXISTS (SELECT 1 FROM "Backups" b WHERE b."OrganizationId"=a."OrganizationId" AND strpos(b."Payload"::text,a."Key")>0)
            AND NOT EXISTS (SELECT 1 FROM "Domains" d WHERE d."OrganizationId"=a."OrganizationId" AND strpos(d."PublishedBusiness"::text,a."Key")>0)
            ORDER BY a."CreatedAt",a."Id" LIMIT 50
            """).AsNoTracking().ToArrayAsync(ct);
        return new JsonArray(assets.Select(a => (JsonNode)new JsonObject { ["bucket"] = a.Kind == "product" ? "menu-images" : "restaurant-assets", ["path"] = a.Key[5..] }).ToArray());
    }
    public async Task<JsonObject> CleanupAsync(Guid org, JsonObject input, CancellationToken ct)
    {
        JsonData.Keys(input, "files");
        var files = JsonData.Array(input["files"]);
        if (files.Count > 50)
        {
            throw JsonData.Invalid();
        }
        var allowed = new HashSet<string>();
        foreach (var node in files)
        {
            var file = JsonData.Obj(node);
            JsonData.Keys(file, "bucket", "path");
            if (JsonData.Text(file, "bucket") is not ("menu-images" or "restaurant-assets"))
            {
                throw JsonData.Invalid();
            }
            allowed.Add("dine/" + JsonData.Text(file, "path"));
        }
        // Commit claims before deleting remote bytes. A remote effect must never become a
        // reusable asset after a later SQL failure rolls back the caller's transaction.
        string[] keys;
        await using (var tx = await db.Database.BeginTransactionAsync(ct))
        {
            _ = await menus.WorkspaceAsync(org, ct, true);
            await menus.LimitOperationAsync(org, "cleanup", ct);
            var unused = await UnusedAsync(org, ct);
            keys = unused.Select(node => "dine/" + JsonData.Text(JsonData.Obj(node), "path")).Where(allowed.Contains).ToArray();
            foreach (string key in keys)
            {
                var row = await db.Assets.SingleAsync(asset => asset.OrganizationId == org && asset.Key == key, ct);
                row.ClaimedAt = DateTimeOffset.UtcNow;
            }
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        }
        using var client = Client();
        int count = 0;
        foreach (string key in keys)
        {
            try
            {
                await client.DeleteObjectAsync(new DeleteObjectRequest { BucketName = config["R2:Bucket"], Key = key }, ct);
            }
            catch (AmazonS3Exception) { throw new DineFault(503, "dine.media_unavailable"); }
            await db.Assets.Where(asset => asset.OrganizationId == org && asset.Key == key && asset.ClaimedAt != null).ExecuteDeleteAsync(ct);
            count++;
        }
        db.Events.Add(new()
        {
            OrganizationId = org,
            Operation = "asset_cleanup",
            Code = "completed"
        });
        await db.SaveChangesAsync(ct);
        return new()
        {
            ["count"] = count
        };
    }
}
