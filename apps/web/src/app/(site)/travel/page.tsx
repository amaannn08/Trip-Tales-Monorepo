"use client";
import { useState } from "react";
import { api } from "@/features/community/controls";
import {
  categories,
  type Category,
  type Result,
} from "@/features/travel/contracts";
export default function Travel() {
  const [mode, setMode] = useState<Category>("hotels"),
    [result, setResult] = useState<Result>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [sort, setSort] = useState("price");
  return (
    <>
      <h1>Compare travel</h1>
      <div className="tabs">
        {categories.map((c) => (
          <button
            key={c}
            disabled={busy}
            aria-pressed={mode === c}
            onClick={() => {
              setMode(c);
              setResult(undefined);
              setError("");
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <form
        className="box fields"
        onChange={() => setResult(undefined)}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const values = Object.fromEntries(new FormData(e.currentTarget));
          try {
            setResult(
              await api("travel/" + mode + "/search", "POST", {
                ...values,
                rooms: Number(values.rooms),
                people: Number(values.people),
              }),
            );
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset className="contents" disabled={busy}>
          <label>
            From
            <input name="origin" required placeholder="Delhi" />
          </label>
          <label>
            Destination
            <input required name="destination" placeholder="Manali" />
          </label>
          <label>
            Start
            <input required type="date" name="start" />
          </label>
          <label>
            End
            <input required type="date" name="end" />
          </label>
          <label>
            Travellers
            <input type="number" min="1" name="people" defaultValue={1} />
          </label>
          <label hidden={mode !== "hotels"}>
            Rooms
            <input type="number" min="1" name="rooms" defaultValue={1} />
          </label>
          <button className="cta">
            {busy ? "Checking…" : "Compare " + mode}
          </button>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <p>
            {result.providersUnavailable > 0 &&
              "Some providers did not respond. "}
            {!result.offers.length &&
              "Live availability is unavailable. Check fares and dates directly with the provider."}
          </p>
          {result.offers.length > 0 && (
            <select
              aria-label="Sort offers"
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="price">Lowest price by category</option>
              <option value="time">Shortest duration</option>
            </select>
          )}
          {[...result.offers]
            .sort((a, b) =>
              sort === "price"
                ? a.scope.localeCompare(b.scope) ||
                  a.amountMinor - b.amountMinor
                : (a.durationMinutes ?? Infinity) -
                  (b.durationMinutes ?? Infinity),
            )
            .map((o) => (
              <div className="box" key={o.provider + o.id}>
                <h2>{o.title}</h2>
                {o.details}
                <p>
                  {o.currency} {o.amountMinor / 100} per {o.scope} ·{" "}
                  {o.taxesIncluded ? "Taxes included" : "Check taxes"} ·{" "}
                  {o.availability}
                </p>
                <p>
                  {o.provider} · {o.sourceType} ·{" "}
                  {new Date(o.retrievedAt).toLocaleString()}
                </p>
                <a href={o.url} target="_blank" rel="noopener noreferrer">
                  Check current offer ↗
                </a>
              </div>
            ))}
          <a
            className="cta"
            href={result.link}
            target="_blank"
            rel="noopener noreferrer"
          >
            Search {mode} on {new URL(result.link).hostname} ↗
          </a>
        </>
      )}
    </>
  );
}
