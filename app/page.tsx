import type { Metadata } from "next";
import HomeClient from "./home-client";
import { getPublishedArticles } from "@/lib/zagraj-public-articles-server";
import { getPublishedCatalogSafe } from "@/lib/zagraj-public-catalog-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const [catalog, articles] = await Promise.all([getPublishedCatalogSafe(), getPublishedArticles().catch(() => [])]);
  return <HomeClient initialCatalog={catalog} articles={articles.slice(0, 4).map(({ slug, title }) => ({ slug, title }))} />;
}
