import { findPublicNames } from "@/features/community";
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
  const names = await findPublicNames(params.get("q") ?? "").catch(() => []);
  return (
    <>
      {names.length > 0 && (
        <section className="box">
          <h2>Communities and travellers</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            {names.map(({ href, label }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </div>
        </section>
      )}
      <Feed
        key={params.toString()}
        initial={initial}
        query={params.toString()}
        explore
      />
    </>
  );
}
