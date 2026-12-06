import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/checkout/"]
      }
    ],
    sitemap: "https://loomloft.in/sitemap.xml"
  };
}
