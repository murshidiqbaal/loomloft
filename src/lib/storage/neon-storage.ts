/**
 * Neon Object Storage — S3-compatible server-side client.
 * Official Neon Object Storage uses the S3 wire protocol with path-style addressing.
 * Credentials are strictly server-side; never expose to the browser.
 */

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { AllowedMimeType, ProviderHealth } from "./storage-types";
import { isNeonStorageConfigured } from "./storage-config";

export class NeonNotConfiguredError extends Error {
  constructor(
    message = "Neon Object Storage is not configured. Add NEON_S3_ENDPOINT, NEON_ACCESS_KEY_ID, NEON_SECRET_ACCESS_KEY, and NEON_BUCKET_NAME to .env.local."
  ) {
    super(message);
    this.name = "NeonNotConfiguredError";
  }
}

export function getNeonBucketName(): string {
  return process.env.NEON_BUCKET_NAME || "loomloft-media";
}

export function getNeonAccessMode(): "public_read" | "private" {
  const mode = (process.env.NEON_BUCKET_ACCESS_MODE || "public_read").toLowerCase();
  return mode === "private" ? "private" : "public_read";
}

let _neonClient: S3Client | null = null;

export function getNeonS3Client(): S3Client {
  if (!isNeonStorageConfigured()) {
    throw new NeonNotConfiguredError();
  }

  if (!_neonClient) {
    const endpoint =
      process.env.NEON_S3_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3 || "";
    const accessKeyId =
      process.env.NEON_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "";
    const secretAccessKey =
      process.env.NEON_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "";
    const region = process.env.NEON_REGION || process.env.AWS_REGION || "us-east-1";

    _neonClient = new S3Client({
      region,
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true, // Required for Neon Object Storage
      maxAttempts: 3,
    });
  }

  return _neonClient;
}

/**
 * Resolves the storefront-safe URL for a Neon Object Storage key.
 * - If bucket access mode is `public_read`, returns the direct S3/CDN public URL.
 * - If bucket access mode is `private`, returns the server proxy route that issues a short-lived signed URL.
 */
export function getNeonPublicOrProxyUrl(objectKey: string): string {
  const cdnBase = process.env.NEON_PUBLIC_CDN_URL?.replace(/\/+$/, "");
  if (cdnBase) {
    return `${cdnBase}/${objectKey}`;
  }

  if (getNeonAccessMode() === "public_read") {
    const endpoint = (
      process.env.NEON_S3_ENDPOINT ||
      process.env.AWS_ENDPOINT_URL_S3 ||
      ""
    ).replace(/\/+$/, "");
    const bucket = getNeonBucketName();
    if (endpoint) {
      return `${endpoint}/${bucket}/${objectKey}`;
    }
  }

  return `/api/storage/neon-proxy?key=${encodeURIComponent(objectKey)}`;
}

export async function getNeonSignedDownloadUrl(
  objectKey: string,
  expiresIn = 300
): Promise<string> {
  const client = getNeonS3Client();
  const command = new GetObjectCommand({
    Bucket: getNeonBucketName(),
    Key: objectKey,
  });
  return getSignedUrl(client, command, { expiresIn });
}

export async function createNeonPresignedUpload(
  objectKey: string,
  contentType: AllowedMimeType,
  expiresIn = 600
) {
  const client = getNeonS3Client();
  const bucket = getNeonBucketName();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: contentType,
    CacheControl: "public, max-age=31536000, immutable",
  });

  const presignedUrl = await getSignedUrl(client, command, { expiresIn });

  return {
    provider: "neon" as const,
    bucket,
    objectKey,
    presignedUrl,
    publicUrl: getNeonPublicOrProxyUrl(objectKey),
    expiresIn,
  };
}

export async function uploadToNeon(
  objectKey: string,
  buffer: Buffer,
  contentType: AllowedMimeType
): Promise<{ bucket: string; objectKey: string; publicUrl: string }> {
  const client = getNeonS3Client();
  const bucket = getNeonBucketName();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: buffer,
      ContentType: contentType,
      ContentLength: buffer.length,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return {
    bucket,
    objectKey,
    publicUrl: getNeonPublicOrProxyUrl(objectKey),
  };
}

export async function deleteFromNeon(objectKey: string): Promise<void> {
  const client = getNeonS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: getNeonBucketName(),
      Key: objectKey,
    })
  );
}

export async function downloadFromNeon(objectKey: string): Promise<Buffer> {
  const client = getNeonS3Client();
  const res = await client.send(
    new GetObjectCommand({
      Bucket: getNeonBucketName(),
      Key: objectKey,
    })
  );

  if (!res.Body) {
    throw new Error(`Neon object empty or not found: ${objectKey}`);
  }

  const bytes = await res.Body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function checkNeonObjectExists(objectKey: string): Promise<{
  exists: boolean;
  size?: number;
  etag?: string;
}> {
  if (!isNeonStorageConfigured()) {
    return { exists: false };
  }

  try {
    const client = getNeonS3Client();
    const res = await client.send(
      new HeadObjectCommand({
        Bucket: getNeonBucketName(),
        Key: objectKey,
      })
    );
    return {
      exists: true,
      size: res.ContentLength,
      etag: res.ETag,
    };
  } catch {
    return { exists: false };
  }
}

export async function checkNeonHealth(enabled: boolean): Promise<ProviderHealth> {
  const checkedAt = new Date().toISOString();
  const bucket = getNeonBucketName();
  const accessMode = getNeonAccessMode();

  if (!isNeonStorageConfigured()) {
    return {
      provider: "neon",
      configured: false,
      enabled,
      connected: false,
      bucket,
      accessMode,
      message:
        "Neon Object Storage credentials not configured (NEON_S3_ENDPOINT, NEON_ACCESS_KEY_ID, NEON_SECRET_ACCESS_KEY, NEON_BUCKET_NAME).",
      checkedAt,
    };
  }

  try {
    const client = getNeonS3Client();
    await client.send(new HeadBucketCommand({ Bucket: bucket }));
    return {
      provider: "neon",
      configured: true,
      enabled,
      connected: true,
      bucket,
      accessMode,
      message: `Connected to Neon bucket "${bucket}" (${accessMode}).`,
      checkedAt,
    };
  } catch (err) {
    return {
      provider: "neon",
      configured: true,
      enabled,
      connected: false,
      bucket,
      accessMode,
      message: err instanceof Error ? err.message : "Neon Object Storage connection failed.",
      checkedAt,
    };
  }
}
