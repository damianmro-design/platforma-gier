import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cleanRoomCode } from "@/lib/room-code.mjs";
import PilotClient from "./pilot-client";

export const metadata: Metadata = { title: "Pilot prowadzącego | zaGRAj" };

export default async function PilotPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ kod?: string }> }) {
  const { code: rawCode } = await params;
  const code = cleanRoomCode(rawCode);
  if (!code) notFound();
  return <PilotClient code={code} showCode={Boolean((await searchParams).kod)} />;
}
