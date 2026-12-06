import { MetadataRoute } from "next";
import { getSupabaseAdminClient } from "@/lib/supabase/storage";
import { isSupabaseStorageConfigured } from "@/lib/storage/storage-config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://loomloft.in";

  const staticRoutes = [
    "",
    "/collections",
    "/products",
    "/about",
    "/contact",
    "/wishlist",
    "/cart",
    "/checkout",
    "/style-finder",
    "/community",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));

  let productRoutes: MetadataRoute.Sitemap = [];
  let collectionRoutes: MetadataRoute.Sitemap = [];

  if (isSupabaseStorageConfigured()) {
    try {
      const supabase = getSupabaseAdminClient();
      const [prodRes, colRes] = await Promise.all([
        supabase.from("products").select("slug, updated_at"),
        supabase.from("collections").select("slug, updated_at"),
      ]);

      productRoutes = (prodRes.data ?? []).map((p) => ({
        url: `${baseUrl}/products/${p.slug}`,
        lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.9,
      }));

      collectionRoutes = (colRes.data ?? []).map((c) => ({
        url: `${baseUrl}/collections/${c.slug}`,
        lastModified: c.updated_at ? new Date(c.updated_at) : new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.85,
      }));
    } catch {
      // Fallback to static routes if Supabase is unreachable during build
    }
  }

  return [...staticRoutes, ...productRoutes, ...collectionRoutes];
}
