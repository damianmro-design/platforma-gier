import type { Metadata } from "next";
import HomeClient from "./home-client";
import { getPublishedCatalogSafe } from "@/lib/zagraj-public-catalog-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const catalog = await getPublishedCatalogSafe();
  return <HomeClient initialCatalog={catalog} />;
}
