import { Login, currentUser, destination } from "@/features/auth";
import { redirect } from "next/navigation";
import { config } from "@/shared/config";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const next = destination((await searchParams).next);
  if (await currentUser()) redirect(next);
  return (
    <Login
      next={next}
      google={config().google === "true"}
      failed={(await searchParams).error === "google"}
    />
  );
}
