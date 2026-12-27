import Link from "next/link";
import { z } from "zod";
import { currentUser } from "@/features/auth";
import {
  listUserInquiries,
  packageSearchSchema,
  searchPackages,
} from "@/features/agents";
import { PackagesCatalog } from "@/features/agents/packages-view";
import { ApiError } from "@/shared/admin";

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" && value.trim()) query.set(key, value);
  }

  let initialFilters;
  let initialPackages;
  try {
    initialFilters = packageSearchSchema.parse({
      destination: query.get("destination") ?? undefined,
      days: query.get("days") ?? undefined,
      people: query.get("people") ?? undefined,
      maxBudgetInr: query.get("maxBudgetInr") ?? undefined,
      month: query.get("month") ?? undefined,
    });
    initialPackages = await searchPackages(query);
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof ApiError) {
      return (
        <section className="box">
          <h1>Check your package filters</h1>
          <p>
            One or more search filters were invalid.{" "}
            <Link href="/packages">Reset filters</Link>.
          </p>
        </section>
      );
    }
    throw error;
  }

  const user = await currentUser();
  const userInquiries = user
    ? await listUserInquiries(user.id).catch(() => [])
    : [];

  return (
    <PackagesCatalog
      initialPackages={initialPackages}
      initialFilters={initialFilters}
      userInquiries={userInquiries}
    />
  );
}
