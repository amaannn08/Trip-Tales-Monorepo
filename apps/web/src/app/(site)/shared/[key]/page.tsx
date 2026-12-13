import { admin } from "@/shared/admin";
import { ReadOnly } from "@/features/planning/view";
import { notFound } from "next/navigation";
import { z } from "zod";
export const metadata = { robots: { index: false } };
export default async function Shared({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  if (!z.uuid().safeParse(key).success) notFound();
  const { data } = await admin()
    .from("itineraries")
    .select("plan")
    .eq("share_id", key)
    .maybeSingle();
  if (!data) notFound();
  return <ReadOnly value={data.plan} />;
}
