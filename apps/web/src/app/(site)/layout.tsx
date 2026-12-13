import Link from "next/link";
import { MountainSnow, Plus, Compass, NotebookPen } from "lucide-react";
import { currentUser } from "@/features/auth";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();
  return (
    <div className="site">
      <header>
        <Link href="/" className="brand">
          <MountainSnow />
          Trip Tales
        </Link>
        <nav>
          <Link href="/explore">
            <Compass />
            Explore
          </Link>
          <Link href="/posts/new" className="cta">
            <Plus />
            Share a trip
          </Link>
          {user && (
            <Link href="/my-posts">
              <NotebookPen />
              My posts
            </Link>
          )}
        </nav>
        <Link href={user ? "/account" : "/login"}>
          {user ? "Account" : "Sign in"}
        </Link>
      </header>
      <div className="wrap">{children}</div>
    </div>
  );
}
