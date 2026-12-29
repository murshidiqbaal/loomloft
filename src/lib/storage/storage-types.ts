/**
 * Shared types for LoomLoft's Dual Image Storage Architecture
 * Providers: 'supabase' (Supabase Storage) | 'neon' (Neon Object Storage)
 */

export type StorageProvider = "supabase" | "neon";
export type StorageDestination = "auto" | StorageProvider;

export type AssetType =
  | "product"
  | "offer-product"
  | "collection"
  | "banner"
  | "logo"
  | "homepage"
  | "promotional"
  | "general";

export type AllowedMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/avif";

export type UploadStatus = "pending" | "completed" | "failed" | "missing";

export interface StorageConfig {
  supabaseAllocationPercent: number;
  neonAllocationPercent: number;
  autoRoutingEnabled: boolean;
  supabaseEnabled: boolean;
  neonEnabled: boolean;
  fallbackProvider: StorageProvider | "none";
  categoryOverrides: Partial<Record<AssetType, StorageProvider>>;
  updatedAt?: string;
}

export interface StorageMetadataRecord {
  id: string;
  table: "product_images" | "media_assets";
  assetType: AssetType;
  entityId?: string | null;
  productId?: string | null;
  storageProvider: StorageProvider;
  storageBucket: string;
  storageObjectKey: string;
  publicUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  width?: number | null;
  height?: number | null;
  altText: string;
  displayOrder: number;
  isPrimary: boolean;
  uploadStatus: UploadStatus;
  checksum?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PresignUploadRequest {
  contentType: AllowedMimeType;
  assetType: AssetType;
  entityId?: string;
  fileName?: string;
  fileSize?: number;
  destination?: StorageDestination;
  batchOffset?: {
    supabasePlanned: number;
    neonPlanned: number;
  };
}

export interface PresignUploadResponse {
  provider: StorageProvider;
  bucket: string;
  objectKey: string;
  presignedUrl: string;
  publicUrl: string;
  token?: string;
  expiresIn: number;
}

export interface DirectUploadRequest {
  buffer: Buffer;
  contentType: AllowedMimeType;
  assetType: AssetType;
  entityId?: string;
  fileName: string;
  altText?: string;
  destination?: StorageDestination;
  isPrimary?: boolean;
  displayOrder?: number;
}

export interface ProviderHealth {
  provider: StorageProvider;
  configured: boolean;
  enabled: boolean;
  connected: boolean;
  bucket: string;
  accessMode: "public" | "public_read" | "private" | "unknown";
  message: string;
  checkedAt: string;
}

export interface StorageStats {
  supabaseCount: number;
  neonCount: number;
  totalCount: number;
  supabasePercent: number;
  neonPercent: number;
  targetSupabasePercent: number;
  targetNeonPercent: number;
  imbalanceCount: number;
  failedCount: number;
  missingCount: number;
  totalBytesSupabase: number;
  totalBytesNeon: number;
  tablesReady: boolean;
  lastSuccessfulUpload?: string | null;
}

export interface MigrationJobResult {
  assetId: string;
  assetTable: "product_images" | "media_assets";
  sourceProvider: StorageProvider;
  destinationProvider: StorageProvider;
  sourceKey: string;
  destinationKey: string;
  status: "completed" | "failed" | "rolled_back";
  fileSize: number;
  checksumVerified: boolean;
  dryRun: boolean;
  newPublicUrl?: string;
  errorMessage?: string;
}
