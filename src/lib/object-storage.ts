import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const UPLOADS_BUCKET = "uploads";

function createS3Client(): S3Client {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION || "auto";
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Neon Object Storage credentials (AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY) are not configured");
  }

  return new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
  });
}

const globalForS3 = globalThis as unknown as { s3Client: S3Client | undefined };

function getS3Client(): S3Client {
  if (!globalForS3.s3Client) {
    globalForS3.s3Client = createS3Client();
  }
  return globalForS3.s3Client;
}

export async function uploadObject(key: string, body: Uint8Array, contentType: string, cacheControl?: string) {
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: cacheControl,
    }),
  );
  return key;
}

export async function getSignedObjectUrl(key: string, expiresInSeconds = 300, downloadName?: string) {
  return getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: UPLOADS_BUCKET,
      Key: key,
      ...(downloadName && {
        ResponseContentDisposition: `attachment; filename="${downloadName}"`,
        ResponseContentType: "application/octet-stream",
      }),
    }),
    { expiresIn: expiresInSeconds },
  );
}

export async function deleteObject(key: string) {
  await getS3Client().send(
    new DeleteObjectCommand({ Bucket: UPLOADS_BUCKET, Key: key }),
  );
}

export async function hasObject(key: string) {
  try {
    await getS3Client().send(new HeadObjectCommand({ Bucket: UPLOADS_BUCKET, Key: key }));
    return true;
  } catch (error) {
    if (error instanceof Error && (error.name === "NotFound" || error.name === "NoSuchKey")) return false;
    throw error;
  }
}
