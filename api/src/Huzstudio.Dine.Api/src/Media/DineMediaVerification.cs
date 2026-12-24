using System.Text;
using System.Text.RegularExpressions;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;

namespace Huzstudio.Dine;

public static class DineMediaVerification
{
    public static async Task VerifyAsync(IConfiguration configuration, CancellationToken cancellationToken)
    {
        string endpoint = configuration["R2:Endpoint"] ?? "";
        string bucket = configuration["R2:Bucket"] ?? "";
        string key = configuration["R2:AccessKeyId"] ?? "";
        string secret = configuration["R2:SecretAccessKey"] ?? "";
        if (!Regex.IsMatch(endpoint, "^https://[a-f0-9]{32}\\.r2\\.cloudflarestorage\\.com/?$", RegexOptions.CultureInvariant)
            || !Regex.IsMatch(bucket, "^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$", RegexOptions.CultureInvariant)
            || key.Length == 0 || secret.Length == 0)
        {
            throw new InvalidOperationException("Private Dine media storage is not configured.");
        }

        string objectKey = "verification/" + Guid.NewGuid().ToString("N") + ".txt";
        byte[] expected = Encoding.UTF8.GetBytes("huzstudio-dine-private-r2-verification-v1");
        using var client = new AmazonS3Client(new BasicAWSCredentials(key, secret), new AmazonS3Config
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
        bool created = false;
        try
        {
            await using var body = new MemoryStream(expected, false);
            created = true;
            await client.PutObjectAsync(new PutObjectRequest
            {
                BucketName = bucket,
                Key = objectKey,
                InputStream = body,
                ContentType = "text/plain",
                UseChunkEncoding = false,
                DisablePayloadSigning = true,
                AutoCloseStream = false
            }, cancellationToken);
            using var response = await client.GetObjectAsync(new GetObjectRequest
            {
                BucketName = bucket,
                Key = objectKey
            }, cancellationToken);
            await using var output = new MemoryStream();
            await response.ResponseStream.CopyToAsync(output, cancellationToken);
            if (!expected.AsSpan().SequenceEqual(output.ToArray()))
            {
                throw new InvalidOperationException("Private Dine media storage returned unexpected verification data.");
            }

            await client.DeleteObjectAsync(new DeleteObjectRequest
            {
                BucketName = bucket,
                Key = objectKey
            }, cancellationToken);
            created = false;
            Console.WriteLine("Dine private media storage verification passed: owned object uploaded, read and deleted.");
        }
        catch (Exception error)
        {
            if (created)
            {
                try
                {
                    using var cleanupDeadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
                    await client.DeleteObjectAsync(new DeleteObjectRequest { BucketName = bucket, Key = objectKey }, cleanupDeadline.Token);
                }
                catch (Exception cleanupError) when (cleanupError is not OperationCanceledException)
                {
                    throw new InvalidOperationException("Private Dine media verification failed; its owned verification object may need cleanup.");
                }
            }
            if (error is OperationCanceledException)
            {
                throw;
            }
            throw new InvalidOperationException("Private Dine media verification failed; provider diagnostics were suppressed.");
        }
    }
}
