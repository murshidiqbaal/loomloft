import { randomUUID, createHash } from "crypto";
import type {
  AllowedMimeType,
  AssetType,
  StorageDestination,
  StorageProvider,
} from "./storage-types";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES: AllowedMimeType[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

export const ALLOWED_ASSET_TYPES: AssetType[] = [
  "product",
  "offer-product",
  "collection",
  "banner",
  "logo",
  "homepage",
  "promotional",
  "general",
];

export function validateMimeType(contentType: string): contentType is AllowedMimeType {
  return ALLOWED_MIME_TYPES.includes(contentType as AllowedMimeType);
}

export function validateAssetType(assetType: string): assetType is AssetType {
  return ALLOWED_ASSET_TYPES.includes(assetType as AssetType);
}

export function validateProvider(provider: string): provider is StorageProvider {
  return provider === "supabase" || provider === "neon";
}

export function validateDestination(dest: string): dest is StorageDestination {
  return dest === "auto" || dest === "supabase" || dest === "neon";
}

export function validateFileSize(size: number): boolean {
  return typeof size === "number" && Number.isFinite(size) && size > 0 && size <= MAX_FILE_SIZE_BYTES;
}

export function validateAllocationPercentages(
  supabasePercent: number,
  neonPercent: number
): boolean {
  return (
    Number.isInteger(supabasePercent) &&
    Number.isInteger(neonPercent) &&
    supabasePercent >= 0 &&
    neonPercent >= 0 &&
    supabasePercent + neonPercent === 100
  );
}

export function mimeToExtension(contentType: AllowedMimeType): string {
  const map: Record<AllowedMimeType, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
  };
  return map[contentType] ?? "webp";
}

export const PRODUCT_CATEGORY_FOLDERS = [
  "kanchipuram",
  "banarasi",
  "soft-silk",
  "bridal",
  "festive",
  "zari",
  "everyday",
] as const;

export type ProductCategoryFolder = (typeof PRODUCT_CATEGORY_FOLDERS)[number];

export function mapCategoryToFolder(categoryHint?: string): ProductCategoryFolder {
  const s = (categoryHint || "").toLowerCase();
  if (s.includes("kanchi")) return "kanchipuram";
  if (s.includes("banaras")) return "banarasi";
  if (s.includes("soft")) return "soft-silk";
  if (s.includes("bridal") || s.includes("wedding")) return "bridal";
  if (s.includes("festiv")) return "festive";
  if (s.includes("zari")) return "zari";
  return "everyday";
}

/**
 * Prevents path traversal and validates object keys for both Supabase and Neon.
 */
export function isValidObjectKey(objectKey: string): boolean {
  if (typeof objectKey !== "string" || objectKey.length < 5 || objectKey.length > 512) {
    return false;
  }
  if (objectKey.includes("..") || objectKey.startsWith("/") || objectKey.includes("\\")) {
    return false;
  }
  const allowedPrefixes = [
    "kanchipuram/",
    "banarasi/",
    "soft-silk/",
    "bridal/",
    "festive/",
    "zari/",
    "everyday/",
    "products/",
    "categories/",
    "collections/",
    "banners/",
    "logos/",
    "homepage/",
    "promotional/",
    "general/",
    "loomloft/products/",
    "loomloft/collections/",
    "loomloft/banners/",
    "loomloft/logos/",
    "loomloft/homepage/",
    "loomloft/promotional/",
    "loomloft/general/",
  ];
  return allowedPrefixes.some((prefix) => objectKey.startsWith(prefix));
}

/**
 * Generates a unique, collision-free object key for the target provider.
 */
export function generateObjectKey(
  provider: StorageProvider,
  assetType: AssetType,
  contentType: AllowedMimeType,
  entityId?: string,
  productCategory?: string
): string {
  const ext = mimeToExtension(contentType);
  const uuid = randomUUID();

  if (assetType === "product" && provider === "supabase") {
    const categoryFolder = mapCategoryToFolder(productCategory);
    const safeId = (entityId || `prod-${Date.now()}`)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 64);
    return `${categoryFolder}/${safeId}/${uuid}.${ext}`;
  }

  const folderMap: Record<AssetType, string> = {
    product: "products",
    "offer-product": "offer-products",
    collection: "collections",
    banner: "banners",
    logo: "logos",
    homepage: "homepage",
    promotional: "promotional",
    general: "general",
  };
  const folder = folderMap[assetType] || "general";
  const prefix = provider === "neon" ? `loomloft/${folder}` : folder;

  if (entityId && entityId.trim().length > 0) {
    const safeId = entityId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
    return `${prefix}/${safeId}/${uuid}.${ext}`;
  }
  return `${prefix}/${uuid}.${ext}`;
}

export function computeSha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}
