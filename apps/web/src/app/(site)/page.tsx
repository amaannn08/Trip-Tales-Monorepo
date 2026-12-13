import { search } from "@/features/search";
import { Feed } from "@/features/posts/feed";
export default async function Home() {
  return <Feed initial={await search(new URLSearchParams())} query="" />;
}
