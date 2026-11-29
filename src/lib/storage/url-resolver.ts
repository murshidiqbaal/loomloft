import type { StorageProvider } from "./storage-types";

export const DEFAULT_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80";

export interface ResolvableImageInput {
  imageUrl?: string | null;
  publicUrl?: string | null;
  storageProvider?: StorageProvider | null;
  storageObjectKey?: string | null;
  storageBucket?: string | null;
}

/**
 * Central Image URL Resolver for Storefront & Admin UI.
 * Works identically whether an image is stored in Supabase Storage or Neon Object Storage.
 * Never guesses the provider from the URL when metadata is provided.
 */
export function resolveImageUrl(
  input: string | ResolvableImageInput | null | undefined,
  fallback: string = DEFAULT_FALLBACK_IMAGE
): string {
  if (!input) return fallback;

  if (typeof input === "string") {
    const trimmed = input.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }

  const directUrl = (input.imageUrl || input.publicUrl || "").trim();
  if (directUrl.length > 0) {
    return directUrl;
  }

  if (input.storageProvider === "neon" && input.storageObjectKey) {
    return `/api/storage/neon-proxy?key=${encodeURIComponent(input.storageObjectKey)}`;
  }

  return fallback;
}
