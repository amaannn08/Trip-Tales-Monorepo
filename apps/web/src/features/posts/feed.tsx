"use client";
import { useState } from "react";
import Link from "next/link";
import { Interactions, useStats } from "../community/controls";
import {
  Search,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  Calendar,
  Wallet,
  Image as ImageIcon,
} from "lucide-react";
import { currencies, groups, type Story } from "./schema";
import type { search } from "../search";

function isRedditStory(item: Story): boolean {
  const extra = item as Story & {
    source_url?: string | null;
    reddit_thread_id?: string | null;
  };
  return Boolean(
    item.reddit_story_sources ||
      extra.source_url?.includes("reddit.com") ||
      extra.reddit_thread_id,
  );
}

function spriteClass(
  item: Story,
): "sikkim" | "goa" | "meghalaya" | "ladakh" | null {
  const haystack = `${item.community ?? ""} ${item.destination ?? ""}`.toLowerCase();
  if (haystack.includes("sikkim")) return "sikkim";
  if (haystack.includes("goa")) return "goa";
  if (haystack.includes("meghalaya")) return "meghalaya";
  if (haystack.includes("ladakh")) return "ladakh";
  return null;
}

function seasonLabel(item: Story): string | null {
  if (!item.start_date) return null;
  const parsed = new Date(item.start_date);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", { month: "short" });
}

function formatBudget(item: Story): string | null {
  if (item.budget_per_person == null) return null;
  const prefix = item.currency === "INR" ? "₹" : `${item.currency} `;
  return `${prefix}${item.budget_per_person.toLocaleString("en-IN")}`;
}

function askPrompt(item: Story): string {
  const parts = [`Tell me more about ${item.destination || item.title}`];
  if (item.duration_days) parts.push(`for ${item.duration_days} days`);
  if (item.budget_per_person != null) {
    parts.push(`around ${item.currency} ${item.budget_per_person} per person`);
  }
  return parts.join(" ");
}

export function Cards({
  items,
  mine = false,
}: {
  items: Story[];
  mine?: boolean;
}) {
  const { stats, reload } = useStats(mine ? [] : items.map((p) => p.id));
  return (
    <div className="stories">
      {items.map((item) => {
        const href = "/posts/" + item.id + (mine ? "/edit" : "");
        const reddit = isRedditStory(item);
        const primaryPhoto = item.post_media[0]?.url;
        const sprite = spriteClass(item);
        const season = seasonLabel(item);
        const budget = formatBudget(item);
        const hasBanner = Boolean(primaryPhoto || sprite);
        return (
          <article className="card feedpost" key={item.id}>
            <div className="byline">
              <span className="avatar">
                {(item.community || item.destination || "T")[0].toUpperCase()}
              </span>
              <div>
                {item.community ? (
                  <Link href={"/t/" + item.community}>t/{item.community}</Link>
                ) : (
                  item.post_type
                )}
                <div className="muted">
                  {item.profiles.username ? (
                    <Link href={"/u/" + item.profiles.username}>
                      @{item.profiles.username}
                    </Link>
                  ) : (
                    item.profiles.display_name
                  )}{" "}
                  ·{" "}
                  {item.published_at
                    ? new Date(item.published_at).toLocaleDateString("en-GB")
                    : "Draft"}
                  {reddit && (
                    <>
                      {" "}
                      ·{" "}
                      {item.reddit_story_sources?.subreddit
                        ? `r/${item.reddit_story_sources.subreddit} · `
                        : ""}
                      <span>Via Reddit</span>
                    </>
                  )}
                </div>
              </div>
              {(item.pinned || !reddit) && (
                <span className="byline-badge pill-badge">
                  {item.pinned ? "Pinned" : item.flair || item.post_type}
                </span>
              )}
            </div>
            <Link href={href}>
              <h2 className="posttitle">{item.title || "Untitled draft"}</h2>
              <p className="postexcerpt line-clamp-3">{item.description}</p>
            </Link>
            {hasBanner ? (
              <Link
                href={href}
                aria-label={item.title || item.destination || "Trip story"}
                className={
                  primaryPhoto
                    ? "postphoto"
                    : `postphoto photograph ${sprite ?? ""}`
                }
                style={
                  primaryPhoto
                    ? { backgroundImage: `url("${primaryPhoto}")` }
                    : undefined
                }
              >
                {(item.destination ||
                  item.duration_days ||
                  budget ||
                  season) && (
                  <div className="postmeta">
                    {item.destination && (
                      <span className="pill green">
                        <MapPin size={13} />
                        {item.destination}
                      </span>
                    )}
                    {item.duration_days && (
                      <span className="pill">
                        <Calendar size={13} />
                        {item.duration_days} days
                      </span>
                    )}
                    {budget && (
                      <span className="pill sand">
                        <Wallet size={13} />
                        {budget} / person
                      </span>
                    )}
                    {season && <span className="pill">{season}</span>}
                  </div>
                )}
                <span className="phototag">
                  <ImageIcon size={13} />
                  {item.post_media.length > 1
                    ? `${item.post_media.length} trip photos`
                    : primaryPhoto
                      ? "View trip photo"
                      : `${item.destination || "India"} route`}
                </span>
              </Link>
            ) : (
              <div className="meta-chips">
                {item.destination && (
                  <span className="meta-chip meta-chip-place">
                    <MapPin size={13} />
                    {item.destination}
                  </span>
                )}
                {item.duration_days && (
                  <span className="meta-chip">
                    <Calendar size={13} />
                    {item.duration_days} days
                  </span>
                )}
                {budget && (
                  <span className="meta-chip">
                    <Wallet size={13} />
                    {budget} / person
                  </span>
                )}
                {season && <span className="meta-chip">{season}</span>}
              </div>
            )}
            {mine ? (
              <div className="interactions">
                <Link href={href}>Edit {item.status}</Link>
              </div>
            ) : (
              <div className="postactions">
                <Interactions
                  post={item}
                  stats={stats[item.id]}
                  reload={reload}
                />
                <Link
                  className="act ai"
                  href={"/ask?q=" + encodeURIComponent(askPrompt(item))}
                >
                  <Sparkles size={14} />
                  <span>Ask AI</span>
                </Link>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
export function Feed({
  initial,
  query,
  explore = false,
}: {
  initial: Awaited<ReturnType<typeof search>>;
  query: string;
  explore?: boolean;
}) {
  const [page, setPage] = useState(initial);
  const [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  const params = new URLSearchParams(query);
  const get = (key: string) => params.get(key) || "";
  async function more() {
    setBusy(true);
    setFailed(false);
    try {
      params.set("cursor", page.nextCursor!);
      const response = await fetch(
        (explore ? "/api/search?" : "/api/v1/feed?") + params,
      );
      if (!response.ok) throw Error();
      const result = await response.json();
      setPage({
        ...result,
        items: [
          ...new Map(
            [...page.items, ...result.items].map((item) => [item.id, item]),
          ).values(),
        ],
      });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {explore && (
        <form action="/explore">
          <div className={explore ? "finder" : "hero"}>
            <h1>{explore ? "Explore trips" : "Where to next?"}</h1>
            <div className="searchbar">
              <Search />
              <input
                name="q"
                aria-label="Search trips"
                maxLength={160}
                defaultValue={get("q")}
                placeholder="Try Jibhi or quiet beaches"
              />
              <button className="cta">Search</button>
            </div>
          </div>
          {explore && (
            <details
              open={[...params.keys()].some(
                (key) => key !== "q" && get(key) !== "",
              )}
            >
              <summary>
                <SlidersHorizontal size={18} /> Filters and sorting
              </summary>
              <div className="fields">
                {[
                  ["destination", "Destination"],
                  ["origin", "Starting from"],
                  ["tag", "Tag"],
                  ["minBudget", "Minimum budget"],
                  ["maxBudget", "Maximum budget"],
                  ["duration", "Days"],
                  ["month", "Month (1–12)"],
                  ["rating", "Minimum rating"],
                ].map(([key, label], i) => (
                  <label key={key}>
                    {label}
                    <input
                      name={key}
                      defaultValue={get(key)}
                      type={i < 3 ? "text" : "number"}
                      min={i < 3 ? undefined : 0}
                    />
                  </label>
                ))}
                {Object.entries({
                  travelGroup: groups,
                  currency: currencies,
                  sort: ["relevance", "latest", "budget", "rating"],
                }).map(([key, options]) => (
                  <label key={key}>
                    {key === "travelGroup" ? "Travel group" : key}
                    <select name={key} defaultValue={get(key)}>
                      <option value="">Any</option>
                      {options.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                ))}
                <button className="cta">Apply filters</button>
                <Link href="/explore">Clear filters</Link>
              </div>
            </details>
          )}
        </form>
      )}
      {page.items.length ? (
        <Cards items={page.items} />
      ) : (
        <div className="empty">
          {explore ? (
            <>
              <p>No trips match these filters.</p>
              <Link href="/explore">Explore all trips</Link>
            </>
          ) : (
            <>
              <h2>No stories here yet</h2>
              <p>Share your route, what it cost and what you’d do again.</p>
              <Link className="cta" href="/posts/new">
                Share a trip
              </Link>
            </>
          )}
        </div>
      )}
      {page.nextCursor && (
        <button className="cta" disabled={busy} onClick={more}>
          {busy ? "Loading…" : failed ? "Retry" : "Load more"}
        </button>
      )}
    </>
  );
}
