import { notFound } from "next/navigation";
import { EVENINGS } from "@/lib/evenings";
import { renderInspirationOg } from "@/lib/inspiration-og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Gotowy plan wieczoru od zaGRAj";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const evening = EVENINGS.find((item) => item.slug === slug);
  if (!evening) notFound();
  return renderInspirationOg(evening.title, evening.steps.flatMap((step) => step.game ?? []), "Zobacz plan wieczoru na zagraj.fun");
}
