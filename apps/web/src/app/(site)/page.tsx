import { currentUser } from "@/features/auth";
import { feed } from "@/features/community";
import { Feed } from "@/features/posts/feed";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Compass,
  MapPin,
  Sparkles,
} from "lucide-react";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const mode = (await searchParams).mode || "home";
  const params = new URLSearchParams({ mode });
  return (
    <>
      <section className="feature" aria-label="Featured India destinations">
        <div className="feature-hero photograph sikkim">
          <div className="feature-layout">
            <div className="feature-copy">
              <div className="eyebrow">Explore India</div>
              <h1>Real India trip reports &amp; AI route planning</h1>
              <p>
                Honest budgets, verified partner packages, and day-by-day
                itineraries built from real journeys.
              </p>
              <div className="row">
                <Link className="cta" href="/ask">
                  <Sparkles size={16} />
                  <span>Ask AI to plan</span>
                </Link>
                <Link className="btn-glass" href="/packages">
                  <Briefcase size={16} />
                  <span>Browse packages</span>
                </Link>
              </div>
            </div>
            <aside className="hero-glass" aria-label="Featured quick plan">
              <div className="glass-heading">
                <Compass size={22} className="ico" />
                <h2>Popular India circuits</h2>
              </div>
              <div className="glass-inset">
                <div className="row">
                  <div>
                    <small>Quick-start itinerary</small>
                    <strong>Sikkim · 5 days</strong>
                  </div>
                  <span className="glass-tag">
                    <MapPin size={13} />
                    ₹14,500
                  </span>
                </div>
                <div className="glass-tags">
                  <Link className="glass-tag" href="/t/sikkim">
                    Sikkim
                  </Link>
                  <Link className="glass-tag" href="/t/goa">
                    Goa
                  </Link>
                  <Link className="glass-tag" href="/t/meghalaya">
                    Meghalaya
                  </Link>
                  <Link className="glass-tag" href="/t/ladakh">
                    Ladakh
                  </Link>
                </div>
              </div>
              <Link className="glass-action" href="/plan">
                <span>Open trip planner</span>
                <ArrowRight size={16} />
              </Link>
            </aside>
          </div>
        </div>
      </section>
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
