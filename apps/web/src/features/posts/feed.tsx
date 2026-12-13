"use client";
import { useState } from "react";
import Link from "next/link";
import { Interactions, useStats } from "../community/controls";
import { Search, MapPin, SlidersHorizontal } from "lucide-react";
import { currencies, groups, type Story } from "./schema";
import type { search } from "../search";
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
        return (
          <div className="story" key={item.id}>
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
                </div>
              </div>
              <span>
                {item.pinned
                  ? "Pinned"
                  : item.reddit_story_sources
                    ? "Via Reddit"
                    : item.flair || item.post_type}
              </span>
            </div>
            <Link href={href}>
              <h2>{item.title || "Untitled draft"}</h2>
              <p className="line-clamp-3">{item.description}</p>
            </Link>
            {item.post_media.length > 0 && (
              <div className="strip">
                {item.post_media.map((photo) => (
                  <Link
                    key={photo.id}
                    href={href}
                    className="cover"
                    aria-label={item.title}
                    style={{ backgroundImage: 'url("' + photo.url + '")' }}
                  />
                ))}
              </div>
            )}
            <div className="place">
              <MapPin size={16} />
              {[
                item.destination,
                item.duration_days && item.duration_days + " days",
                item.budget_per_person != null &&
                  item.currency + " " + item.budget_per_person + " / person",
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
            {mine ? (
              <Link href={href}>Edit {item.status}</Link>
            ) : (
              <Interactions
                post={item}
                stats={stats[item.id]}
                reload={reload}
              />
            )}
          </div>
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
