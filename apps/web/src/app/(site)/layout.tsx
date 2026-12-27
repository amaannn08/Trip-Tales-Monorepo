import Link from "next/link";
import {
  MountainSnow,
  Search,
  Plus,
  Compass,
  House,
  Bookmark,
  NotebookPen,
  Users,
  Flame,
  Bell,
  Route,
  MessageSquareText,
  ShieldCheck,
  BusFront,
  Briefcase,
  Settings,
} from "lucide-react";
import { currentUser } from "@/features/auth";
import { directory } from "@/features/community";
import { Theme } from "@/features/community/theme";
import { admin } from "@/shared/admin";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await currentUser();
  const groups = await directory(user?.id);
  const { count } = user
    ? await admin()
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("seen", false)
    : { count: 0 };
  const joined = groups.filter((g) => g.role && g.role !== "banned");
  const topNav = [
    ["/", "Home"],
    ["/explore", "Explore"],
    ["/ask", "Ask AI"],
    ["/plan", "Plan"],
    ["/packages", "Packages"],
  ] as const;
  const links = [
    ["/", House, "Home"],
    ["/?mode=popular", Flame, "Popular"],
    ["/explore", Compass, "Explore"],
    ["/communities", Users, "Communities"],
    ["/ask", MessageSquareText, "Ask Trip Tales"],
    ["/plan", Route, "My trips"],
    ["/packages", Briefcase, "Packages"],
    ["/travel", BusFront, "Compare travel"],
    ["/saved", Bookmark, "Saved"],
    ["/my-posts", NotebookPen, "My posts"],
    ["/settings", Settings, "Settings"],
    ["/moderation", ShieldCheck, "Moderation"],
  ] as const;
  return (
    <div className="site">
      <header>
        <Link href="/" className="brand">
          <MountainSnow />
          Trip Tales
        </Link>
        <div className="topnav" aria-label="Primary navigation">
          {topNav.map(([url, label]) => (
            <Link key={url} href={url}>
              {label}
            </Link>
          ))}
        </div>
        <form action="/explore" className="global">
          <Search />
          <input
            name="q"
            type="search"
            aria-label="Search Trip Tales"
            placeholder="Search trips, places and communities"
          />
        </form>
        <Theme />
        <Link href="/posts/new" className="cta">
          <Plus />
          Create
        </Link>
        <Link
          aria-label="Notifications"
          href="/notifications"
          className="icon-btn"
        >
          <Bell />
          {count || ""}
        </Link>
        <Link href={user ? "/account" : "/login"} className="signin-link">
          {user ? "Account" : "Sign in"}
        </Link>
      </header>
      <div className="workspace">
        <div className="sidebar">
          {links.map(([url, Icon, title]) => (
            <Link key={url} href={url}>
              <Icon />
              {title}
            </Link>
          ))}
          <hr />
          <h3>
            {joined.length ? "Joined communities" : "Discover communities"}
          </h3>
          {(joined.length ? joined : groups).slice(0, 10).map((group) => (
            <Link key={group.slug} href={"/t/" + group.slug}>
              <span className="avatar">{group.name[0]}</span>t/{group.name}
            </Link>
          ))}
        </div>
        <div className="wrap">{children}</div>
        <div className="rail">
          <div className="adventure">
            <h2>Where to next?</h2>
            <p>Build a day-by-day plan around your budget.</p>
            <Link className="cta" href="/plan">
              Plan a trip
            </Link>
          </div>
          <div className="box">
            <h3>Explore communities</h3>
            {groups.slice(0, 6).map((g) => (
              <Link key={g.slug} href={"/t/" + g.slug}>
                <span className="avatar">{g.name[0]}</span>
                <div>
                  t/{g.name}
                  <small>{g.members[0].count} members</small>
                </div>
              </Link>
            ))}
            <Link href="/communities">View all →</Link>
          </div>
        </div>
      </div>
      <nav>
        {[
          ["/", House, "Home"],
          ["/explore", Compass, "Explore"],
          ["/ask", MessageSquareText, "Ask AI"],
          ["/packages", Briefcase, "Packages"],
          ["/account", Users, "Me"],
        ].map(([url, Icon, name]) => (
          <Link href={String(url)} key={String(url)}>
            <Icon />
            {String(name)}
          </Link>
        ))}
      </nav>
    </div>
  );
}
