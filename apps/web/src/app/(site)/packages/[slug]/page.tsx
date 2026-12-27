import { notFound } from "next/navigation";
import { currentUser } from "@/features/auth";
import { getPackage } from "@/features/agents";
import { PackageDetailView } from "@/features/agents/packages-view";

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pkg = await getPackage(slug);
  if (!pkg) notFound();
  const user = await currentUser();
  return <PackageDetailView pkg={pkg} isSignedIn={Boolean(user)} />;
}
