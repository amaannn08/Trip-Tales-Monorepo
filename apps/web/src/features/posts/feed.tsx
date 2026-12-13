"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, MapPin, SlidersHorizontal, ArrowRight } from "lucide-react";
import { currencies, groups, type Story } from "./schema";
import type { search } from "../search";
export function Cards({
  items,
  mine = false,
}: {
  items: Story[];
  mine?: boolean;
}) {
  return (
    <div className="cards">
      {items.map((item) => (
        <Link
          key={item.id}
          className="card"
          href={"/posts/" + item.id + (mine ? "/edit" : "")}
        >
          <div
            className="cover"
            style={
              item.post_media[0]?.url
                ? { backgroundImage: 'url("' + item.post_media[0].url + '")' }
                : {}
            }
          >
            {mine && <span>{item.status}</span>}
          </div>
          <div className="place">
            <MapPin size={15} />
            {item.destination || "Destination pending"}
          </div>
          <h2>{item.title || "Untitled draft"}</h2>
          <p>
            {[
              item.duration_days && item.duration_days + " days",
              item.budget_per_person != null &&
                new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: item.currency,
                  maximumFractionDigits: 0,
                }).format(item.budget_per_person) + " per person",
              item.rating && "★ " + item.rating,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="author">
            {item.profiles.display_name}
            <ArrowRight size={17} />
          </div>
        </Link>
      ))}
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
      const response = await fetch("/api/search?" + params);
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
      {!explore && (
        <div className="chips">
          {["All", "Mountains", "Beaches", "Budget", "Solo", "Adventure"].map(
            (tag) => (
              <Link
                href={tag === "All" ? "/" : "/explore?tag=" + tag.toLowerCase()}
                key={tag}
              >
                {tag}
              </Link>
            ),
          )}
        </div>
      )}
      <h2>{explore ? "Search results" : "Latest experiences"}</h2>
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
              <h2>What was your last trip like?</h2>
              <p>Share your route, what it cost and what you’d do again.</p>
              <Link className="cta" href="/posts/new">
                Write the first story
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
