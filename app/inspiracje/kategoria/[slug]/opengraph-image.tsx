import { notFound } from "next/navigation";
import { renderInspirationOg } from "@/lib/inspiration-og";
import { getArticleCategories } from "@/lib/zagraj-public-articles-server";

export const dynamic = "force-dynamic";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Inspiracje zaGRAj";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = (await getArticleCategories()).find((item) => item.slug === slug);
  if (!category) notFound();
  return renderInspirationOg(category.name);
}
