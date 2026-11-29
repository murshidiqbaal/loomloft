import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import type { StorageConfig, StorageProvider } from "./storage-types";
import { validateAllocationPercentages } from "./storage-validation";

export const DEFAULT_STORAGE_CONFIG: StorageConfig = {
  supabaseAllocationPercent: Number(process.env.SUPABASE_ALLOCATION_PERCENT ?? 50),
  neonAllocationPercent: Number(process.env.NEON_ALLOCATION_PERCENT ?? 50),
  autoRoutingEnabled: true,
  supabaseEnabled: true,
  neonEnabled: true,
  fallbackProvider: "supabase",
  categoryOverrides: {},
};

export function isSupabaseStorageConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes("your-project") &&
      !key.includes("your_supabase")
  );
}

export function isNeonStorageConfigured(): boolean {
  const endpoint = process.env.NEON_S3_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3;
  const accessKey = process.env.NEON_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
  const secretKey = process.env.NEON_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.NEON_BUCKET_NAME;
  return Boolean(
    endpoint &&
      accessKey &&
      secretKey &&
      bucket &&
      !endpoint.includes("your-branch") &&
      !accessKey.includes("your_neon")
  );
}

export function isProviderConfigured(provider: StorageProvider): boolean {
  return provider === "supabase"
    ? isSupabaseStorageConfigured()
    : isNeonStorageConfigured();
}

export async function getStorageConfig(): Promise<StorageConfig> {
  if (!isSupabaseStorageConfigured()) {
    return DEFAULT_STORAGE_CONFIG;
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("storage_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_STORAGE_CONFIG;
    }

    return {
      supabaseAllocationPercent: data.supabase_allocation_percent ?? 50,
      neonAllocationPercent: data.neon_allocation_percent ?? 50,
      autoRoutingEnabled: data.auto_routing_enabled ?? true,
      supabaseEnabled: data.supabase_enabled ?? true,
      neonEnabled: data.neon_enabled ?? true,
      fallbackProvider: data.fallback_provider ?? "supabase",
      categoryOverrides: data.category_overrides ?? {},
      updatedAt: data.updated_at,
    };
  } catch {
    return DEFAULT_STORAGE_CONFIG;
  }
}

export async function updateStorageConfig(
  patch: Partial<StorageConfig>
): Promise<StorageConfig> {
  const current = await getStorageConfig();
  const next: StorageConfig = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  if (
    !validateAllocationPercentages(
      next.supabaseAllocationPercent,
      next.neonAllocationPercent
    )
  ) {
    throw new Error(
      "Allocation percentages must be integers that sum to exactly 100%."
    );
  }

  const supabase = getSupabaseAdminClient();
  const { error } = await supabase.from("storage_settings").upsert(
    {
      id: 1,
      supabase_allocation_percent: next.supabaseAllocationPercent,
      neon_allocation_percent: next.neonAllocationPercent,
      auto_routing_enabled: next.autoRoutingEnabled,
      supabase_enabled: next.supabaseEnabled,
      neon_enabled: next.neonEnabled,
      fallback_provider: next.fallbackProvider,
      category_overrides: next.categoryOverrides,
      updated_at: next.updatedAt,
    },
    { onConflict: "id" }
  );

  if (error) {
    throw new Error(`Failed to persist storage_settings: ${error.message}`);
  }

  return next;
}
