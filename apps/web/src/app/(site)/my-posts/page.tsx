import { requireUser } from "@/features/auth";
import { stories } from "@/features/posts";
import { Cards } from "@/features/posts/feed";
import Link from "next/link";
export default async function Mine() {
  const user = await requireUser("/my-posts");
  const items = await stories(undefined, user.id);
  return (
    <>
      <h1>My posts</h1>
      {items.length ? (
        <Cards items={items} mine />
      ) : (
        <Link href="/posts/new">Write your first trip</Link>
      )}
    </>
  );
}
