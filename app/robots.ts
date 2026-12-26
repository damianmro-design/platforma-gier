import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /pokoj/ nie jest blokowany: podglądy linków (Messenger, WhatsApp) muszą móc pobrać zaproszenie,
      // a przed indeksowaniem chroni nagłówek X-Robots-Tag: noindex z next.config.ts.
      disallow: ["/api/", "/gra/", "/komputer/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
