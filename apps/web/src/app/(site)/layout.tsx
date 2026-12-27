import Link from "next/link";
import {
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
  Sparkles,
} from "lucide-react";
import { currentUser } from "@/features/auth";
import { directory } from "@/features/community";
import { Theme } from "@/features/community/theme";
import { admin } from "@/shared/admin";
import { TripTalesLogo } from "@/shared/ui/logo";

const FEATURED_INDIA_SLUGS = [
  "sikkim",
  "goa",
  "meghalaya",
  "darjeeling",
  "arunachal",
  "ladakh",
  "spiti",
  "himachal",
  "kerala",
  "rajasthan",
  "andaman",
  "kashmir",
  "uttarakhand",
  "indiatravel",
];

function rankCommunity(slug: string): number {
  const index = FEATURED_INDIA_SLUGS.indexOf(slug.toLowerCase());
  return index === -1 ? FEATURED_INDIA_SLUGS.length : index;
}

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
  const featuredGroups = [...groups].sort(
    (a, b) => rankCommunity(a.slug) - rankCommunity(b.slug),
  );
  const joined = featuredGroups.filter((g) => g.role && g.role !== "banned");
  const sidebarGroups = (joined.length ? joined : featuredGroups).slice(0, 10);
  const railGroups = featuredGroups.slice(0, 6);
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
        <div className="header-inner">
          <Link href="/" className="brand">
            <TripTalesLogo />
          </Link>
          <form action="/explore" className="global">
            <Search />
            <input
              name="q"
              type="search"
              aria-label="Search Trip Tales"
              placeholder="Search trips, places and communities"
            />
            <span className="shortcut" aria-hidden="true">
              /
            </span>
          </form>
          <div className="header-actions">
            <Link href="/ask" className="ask-pill">
              <Sparkles />
              <span>Ask AI</span>
            </Link>
            <Link href="/posts/new" className="cta">
              <Plus />
              <span>Create</span>
            </Link>
            <Theme />
            <Link
              aria-label="Notifications"
              href="/notifications"
              className="icon-btn"
            >
              <Bell />
              {count ? (
                <span className="notif-badge">
                  {count > 99 ? "99+" : count}
                </span>
              ) : null}
            </Link>
            <Link href={user ? "/account" : "/login"} className="signin-link">
              {user ? "Account" : "Sign in"}
            </Link>
          </div>
        </div>
      </header>
      <div className="workspace">
        <div className="sidebar">
          <div className="sidebar-panel">
            {links.map(([url, Icon, title]) => (
              <Link key={url} href={url}>
                <Icon />
                <span className="community-name">{title}</span>
              </Link>
            ))}
            <hr />
            <h3>
              {joined.length ? "Joined communities" : "Discover communities"}
            </h3>
            {sidebarGroups.map((group) => (
              <Link
                key={group.slug}
                href={"/t/" + group.slug}
                title={"t/" + group.name}
              >
                <span className="avatar">{group.name[0]}</span>
                <span className="community-name">t/{group.name}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="wrap">{children}</div>
        <div className="rail">
          <div className="railhero">
            <Sparkles size={28} />
            <h2>Where to next?</h2>
            <p>Build a day-by-day plan around your budget.</p>
            <Link className="cta" href="/plan">
              Plan a trip
            </Link>
          </div>
          <div className="box">
            <h3>Explore communities</h3>
            {railGroups.map((g) => (
              <Link
                key={g.slug}
                href={"/t/" + g.slug}
                title={"t/" + g.name}
              >
                <span className="avatar">{g.name[0]}</span>
                <div className="rail-meta">
                  <span className="community-name">t/{g.name}</span>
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
