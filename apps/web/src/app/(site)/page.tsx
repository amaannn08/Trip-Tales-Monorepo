import { currentUser } from "@/features/auth";
import { feed } from "@/features/community";
import { Feed } from "@/features/posts/feed";
import Link from "next/link";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const mode = (await searchParams).mode || "home";
  const params = new URLSearchParams({ mode });
  return (
    <>
      <div className="tabs">
        {Object.entries({
          home: "For you",
          latest: "Latest",
          popular: "Popular",
          following: "Following",
        }).map(([key, name]) => (
          <Link key={key} aria-current={mode === key} href={"/?mode=" + key}>
            {name}
          </Link>
        ))}
      </div>
      <Feed
        key={mode}
        initial={await feed((await currentUser())?.id, params)}
        query={params.toString()}
      />
    </>
  );
}
