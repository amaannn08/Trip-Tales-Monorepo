import { search } from "@/features/search";
import { Feed } from "@/features/posts/feed";
import { z } from "zod";
import Link from "next/link";
import { ApiError } from "@/shared/admin";
export default async function Explore({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const params = new URLSearchParams(await searchParams);
  const initial = await search(params).catch((error) => {
    if (error instanceof ApiError || error instanceof z.ZodError) return null;
    throw error;
  });
  if (!initial)
    return (
      <p>
        Check your filters and <Link href="/explore">try again</Link>.
      </p>
    );
  return (
    <Feed
      key={params.toString()}
      initial={initial}
      query={params.toString()}
      explore
    />
  );
}
