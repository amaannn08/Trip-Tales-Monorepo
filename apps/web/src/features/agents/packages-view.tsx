"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import { api } from "@/features/community/controls";
import {
  MONTH_SHORT,
  formatInr,
  formatMonths,
  type AgentPackageWithAgent,
  type PackageInquiryWithDetails,
  type PackageSearchFilters,
} from "./schema";

function scopeLabel(scope: AgentPackageWithAgent["priceScope"]) {
  if (scope === "couple") return "per couple";
  if (scope === "group") return "per group";
  return "per person";
}

function safeExternalUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export function PackagesCatalog({
  initialPackages,
  initialFilters,
  userInquiries = [],
}: {
  initialPackages: AgentPackageWithAgent[];
  initialFilters?: Partial<PackageSearchFilters>;
  userInquiries?: PackageInquiryWithDetails[];
}) {
  const router = useRouter();
  const [packages, setPackages] =
    useState<AgentPackageWithAgent[]>(initialPackages);
  const [destination, setDestination] = useState(
    initialFilters?.destination ?? "",
  );
  const [maxBudgetInr, setMaxBudgetInr] = useState(
    initialFilters?.maxBudgetInr !== undefined
      ? String(initialFilters.maxBudgetInr)
      : "",
  );
  const [days, setDays] = useState(
    initialFilters?.days !== undefined ? String(initialFilters.days) : "",
  );
  const [people, setPeople] = useState(
    initialFilters?.people !== undefined ? String(initialFilters.people) : "",
  );
  const [month, setMonth] = useState(
    initialFilters?.month !== undefined ? String(initialFilters.month) : "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function runFilter(nextParams: URLSearchParams) {
    setBusy(true);
    setError("");
    const qs = nextParams.toString();
    try {
      const data = (await api(
        qs ? `packages?${qs}` : "packages",
        "GET",
      )) as { items: AgentPackageWithAgent[] };
      setPackages(data.items ?? []);
      router.replace(qs ? `/packages?${qs}` : "/packages", { scroll: false });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (destination.trim()) params.set("destination", destination.trim());
    if (maxBudgetInr.trim()) params.set("maxBudgetInr", maxBudgetInr.trim());
    if (days.trim()) params.set("days", days.trim());
    if (people.trim()) params.set("people", people.trim());
    if (month.trim()) params.set("month", month.trim());
    void runFilter(params);
  }

  function handleReset() {
    setDestination("");
    setMaxBudgetInr("");
    setDays("");
    setPeople("");
    setMonth("");
    void runFilter(new URLSearchParams());
  }

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1>Verified Indian Travel Packages</h1>
          <p>
            Handpicked circuits from vetted local operators across Sikkim,
            Meghalaya, Ladakh, Spiti, Kashmir, Kerala, Goa, and more.
          </p>
        </div>
        <Link href="/admin/packages" className="muted">
          Partner / Admin Portal →
        </Link>
      </div>

      <form className="box fields" onSubmit={handleSubmit}>
        <label>
          Destination or State
          <input
            name="destination"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Sikkim, Meghalaya, Ladakh…"
          />
        </label>
        <label>
          Max Budget (INR ₹)
          <input
            name="maxBudgetInr"
            type="number"
            min={0}
            step={500}
            value={maxBudgetInr}
            onChange={(e) => setMaxBudgetInr(e.target.value)}
            placeholder="e.g. 30000"
          />
        </label>
        <label>
          Duration (days ±2)
          <input
            name="days"
            type="number"
            min={1}
            max={30}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            placeholder="e.g. 6"
          />
        </label>
        <label>
          Travellers
          <input
            name="people"
            type="number"
            min={1}
            max={40}
            value={people}
            onChange={(e) => setPeople(e.target.value)}
            placeholder="e.g. 2"
          />
        </label>
        <label>
          Travel Month
          <select
            name="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            style={{ marginBottom: 0 }}
          >
            <option value="">Any month</option>
            {MONTH_SHORT.slice(1).map((label, idx) => (
              <option key={label} value={String(idx + 1)}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="submit" className="cta" disabled={busy}>
            {busy ? "Filtering…" : "Find packages"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={busy}
            style={{
              padding: "12px 16px",
              borderRadius: 12,
              border: "1px solid var(--line)",
            }}
          >
            Reset
          </button>
        </div>
      </form>

      {error && <p role="alert">{error}</p>}

      {userInquiries.length > 0 && (
        <details className="box" style={{ padding: "14px 20px" }}>
          <summary>Your quote requests ({userInquiries.length})</summary>
          <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
            {userInquiries.map((inq) => (
              <div
                key={inq.id}
                style={{
                  borderTop: "1px solid var(--line)",
                  paddingTop: 10,
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div>
                  {inq.package ? (
                    <Link
                      href={`/packages/${inq.package.slug}`}
                      style={{ fontWeight: 650 }}
                    >
                      {inq.package.title}
                    </Link>
                  ) : (
                    <strong>Package inquiry</strong>
                  )}
                  <div className="muted" style={{ fontSize: 13 }}>
                    From {inq.originCity} · {inq.pax} travellers
                    {inq.travelStart ? ` · Start ${inq.travelStart}` : ""}
                    {inq.agent ? ` · ${inq.agent.name}` : ""}
                  </div>
                </div>
                <span
                  style={{
                    background: "var(--tint)",
                    color: "var(--accent)",
                    padding: "4px 10px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 650,
                    alignSelf: "center",
                    textTransform: "capitalize",
                  }}
                >
                  {inq.status}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}

      {packages.length === 0 ? (
        <div className="box" style={{ textAlign: "center", padding: 36 }}>
          <h2>No packages match those filters</h2>
          <p>
            Try widening your budget, removing the month filter, or searching a
            broader state name.
          </p>
          <div style={{ marginTop: 16 }}>
            <button type="button" className="cta" onClick={handleReset}>
              Show all packages
            </button>
          </div>
        </div>
      ) : (
        <div className="cards">
          {packages.map((pkg) => (
            <article
              key={pkg.id}
              className="box card"
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 14,
                margin: 0,
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <span className="place" style={{ margin: 0 }}>
                    <MapPin size={15} />
                    {pkg.destination}
                  </span>
                  <span
                    style={{
                      background: "var(--cloud)",
                      padding: "4px 10px",
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 650,
                    }}
                  >
                    {pkg.durationDays}D / {pkg.durationNights}N
                  </span>
                </div>

                <h2 style={{ marginTop: 10, marginBottom: 8 }}>
                  <Link href={`/packages/${pkg.slug}`}>{pkg.title}</Link>
                </h2>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                    fontSize: 13,
                    marginBottom: 12,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{pkg.agent.name}</span>
                  {pkg.agent.verified && (
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        background: "var(--tint)",
                        color: "var(--accent)",
                        padding: "2px 8px",
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 650,
                      }}
                    >
                      <ShieldCheck size={13} />
                      Verified
                    </span>
                  )}
                  <span
                    className="muted"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 3,
                    }}
                  >
                    <Star size={13} />
                    {pkg.agent.ratingAvg.toFixed(1)}
                  </span>
                </div>

                <div
                  style={{
                    background: "var(--cloud)",
                    padding: "10px 14px",
                    borderRadius: 12,
                    marginBottom: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    flexWrap: "wrap",
                    gap: 6,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 22 }}>
                      {formatInr(pkg.priceInrMinor)}
                    </strong>{" "}
                    <span className="muted" style={{ fontSize: 13 }}>
                      {scopeLabel(pkg.priceScope)}
                    </span>
                  </div>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {pkg.minPax}–{pkg.maxPax} pax
                  </span>
                </div>

                {pkg.highlights.length > 0 && (
                  <ul
                    style={{
                      listStyle: "none",
                      padding: 0,
                      margin: "0 0 10px",
                      display: "grid",
                      gap: 6,
                      fontSize: 14,
                    }}
                  >
                    {pkg.highlights.slice(0, 4).map((item) => (
                      <li
                        key={item}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 8,
                        }}
                      >
                        <Check
                          size={15}
                          style={{
                            color: "var(--accent)",
                            flexShrink: 0,
                            marginTop: 3,
                          }}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {pkg.bestMonths.length > 0 && (
                  <div className="muted" style={{ fontSize: 12 }}>
                    Best months: {formatMonths(pkg.bestMonths)}
                  </div>
                )}
              </div>

              <div className="author" style={{ marginTop: 4 }}>
                <span className="muted">
                  {pkg.customizable ? "Customizable" : "Fixed departure"}
                </span>
                <Link
                  href={`/packages/${pkg.slug}`}
                  className="cta"
                  style={{ padding: "8px 14px", fontSize: 13 }}
                >
                  View details →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

export function PackageDetailView({
  pkg,
  isSignedIn,
}: {
  pkg: AgentPackageWithAgent;
  isSignedIn: boolean;
}) {
  const [originCity, setOriginCity] = useState("");
  const [travelStart, setTravelStart] = useState("");
  const [pax, setPax] = useState(String(Math.max(pkg.minPax, 2)));
  const [budgetInr, setBudgetInr] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState("");

  const websiteHref = safeExternalUrl(pkg.agent.website);

  async function submitInquiry(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = (await api("inquiries", "POST", {
        packageId: pkg.id,
        originCity,
        travelStart: travelStart || undefined,
        pax: Number(pax),
        budgetInr: budgetInr.trim() ? Number(budgetInr) : undefined,
        notes,
      })) as { id: string };
      setSubmittedId(created.id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <Link href="/packages" className="muted">
          ← All verified packages
        </Link>
      </div>

      <section className="box">
        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <span className="place" style={{ margin: 0 }}>
            <MapPin size={15} />
            {pkg.destination}
            {pkg.states.length > 0 ? ` · ${pkg.states.join(", ")}` : ""}
          </span>
          <span
            style={{
              background: "var(--cloud)",
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: 13,
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Clock size={14} />
            {pkg.durationDays} Days / {pkg.durationNights} Nights
          </span>
          {pkg.customizable && (
            <span
              style={{
                background: "var(--tint)",
                color: "var(--accent)",
                padding: "4px 10px",
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Sparkles size={14} />
              Customizable
            </span>
          )}
        </div>

        <h1 style={{ marginBottom: 12 }}>{pkg.title}</h1>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 20,
            alignItems: "center",
            padding: "14px 16px",
            background: "var(--cloud)",
            borderRadius: 14,
            marginBottom: 18,
          }}
        >
          <div>
            <strong style={{ fontSize: 28 }}>
              {formatInr(pkg.priceInrMinor)}
            </strong>{" "}
            <span className="muted">{scopeLabel(pkg.priceScope)}</span>
          </div>
          <div
            className="muted"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <Users size={16} />
            {pkg.minPax}–{pkg.maxPax} travellers
          </div>
          {pkg.bestMonths.length > 0 && (
            <div
              className="muted"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Calendar size={16} />
              Best: {formatMonths(pkg.bestMonths)}
            </div>
          )}
        </div>

        {pkg.highlights.length > 0 && (
          <div>
            <h2>Trip highlights</h2>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                display: "grid",
                gap: 8,
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              }}
            >
              {pkg.highlights.map((h) => (
                <li
                  key={h}
                  style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
                >
                  <Check
                    size={16}
                    style={{
                      color: "var(--accent)",
                      flexShrink: 0,
                      marginTop: 3,
                    }}
                  />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {pkg.itinerarySummary.length > 0 && (
        <section className="box">
          <h2>Day-by-day itinerary</h2>
          <div style={{ display: "grid", gap: 14, marginTop: 12 }}>
            {pkg.itinerarySummary.map((day) => (
              <div
                key={`${day.day}-${day.title}`}
                style={{
                  borderLeft: "3px solid var(--accent)",
                  paddingLeft: 14,
                }}
              >
                <div style={{ fontWeight: 700 }}>
                  Day {day.day}: {day.title}
                </div>
                <p style={{ margin: "4px 0 0" }}>{day.details}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section
        className="box"
        style={{
          display: "grid",
          gap: 24,
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
        }}
      >
        <div>
          <h2>Inclusions</h2>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              display: "grid",
              gap: 8,
            }}
          >
            {pkg.inclusions.map((inc) => (
              <li
                key={inc}
                style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
              >
                <CheckCircle2
                  size={16}
                  style={{
                    color: "var(--accent)",
                    flexShrink: 0,
                    marginTop: 3,
                  }}
                />
                <span>{inc}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Exclusions</h2>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              display: "grid",
              gap: 8,
            }}
          >
            {pkg.exclusions.map((exc) => (
              <li
                key={exc}
                style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
              >
                <XCircle
                  size={16}
                  style={{
                    color: "#b05d32",
                    flexShrink: 0,
                    marginTop: 3,
                  }}
                />
                <span>{exc}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="box">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ margin: 0 }}>{pkg.agent.name}</h2>
            {pkg.agent.verified && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  background: "var(--tint)",
                  color: "var(--accent)",
                  padding: "4px 10px",
                  borderRadius: 999,
                  fontSize: 13,
                  fontWeight: 650,
                }}
              >
                <ShieldCheck size={14} />
                Verified Partner
              </span>
            )}
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Star size={15} />
            <strong>{pkg.agent.ratingAvg.toFixed(1)}</strong> / 5.0
          </span>
        </div>

        <p style={{ marginTop: 8 }}>
          Based in <strong>{pkg.agent.city}</strong> · Covers{" "}
          {pkg.agent.statesCovered.join(", ")}
        </p>
        {pkg.agent.bio && <p>{pkg.agent.bio}</p>}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            marginTop: 12,
            fontSize: 14,
          }}
        >
          {pkg.agent.whatsapp && (
            <span
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Phone size={15} />
              WhatsApp: {pkg.agent.whatsapp}
            </span>
          )}
          {pkg.agent.email && (
            <a
              href={`mailto:${pkg.agent.email}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Mail size={15} />
              {pkg.agent.email}
            </a>
          )}
          {websiteHref && (
            <a
              href={websiteHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Globe size={15} />
              Website ↗
            </a>
          )}
        </div>
      </section>

      <section className="box" id="request-quote">
        <h2>Request Callback / Quote</h2>
        <p>
          Share your departure city and travel window. {pkg.agent.name} will
          respond with availability and a customized quote.
        </p>

        {!isSignedIn ? (
          <div style={{ marginTop: 14 }}>
            <Link
              href={`/login?next=${encodeURIComponent(`/packages/${pkg.slug}`)}`}
              className="cta"
            >
              Sign in to request a quote
            </Link>
          </div>
        ) : submittedId ? (
          <div
            style={{
              background: "var(--tint)",
              color: "var(--accent)",
              padding: 18,
              borderRadius: 14,
              marginTop: 12,
            }}
          >
            <strong>Quote request sent!</strong>
            <div style={{ marginTop: 6, fontSize: 14 }}>
              Reference ID: <code>{submittedId}</code>. You can track your
              request status on the{" "}
              <Link href="/packages" style={{ textDecoration: "underline" }}>
                packages page
              </Link>
              .
            </div>
          </div>
        ) : (
          <form className="fields" onSubmit={submitInquiry}>
            <label>
              Origin City *
              <input
                required
                name="originCity"
                value={originCity}
                onChange={(e) => setOriginCity(e.target.value)}
                placeholder="e.g. Bengaluru, Delhi, Mumbai"
              />
            </label>
            <label>
              Preferred Start Date
              <input
                type="date"
                name="travelStart"
                value={travelStart}
                onChange={(e) => setTravelStart(e.target.value)}
              />
            </label>
            <label>
              Travellers (pax) *
              <input
                required
                type="number"
                min={1}
                max={40}
                name="pax"
                value={pax}
                onChange={(e) => setPax(e.target.value)}
              />
            </label>
            <label>
              Target Budget (INR ₹)
              <input
                type="number"
                min={0}
                step={1000}
                name="budgetInr"
                value={budgetInr}
                onChange={(e) => setBudgetInr(e.target.value)}
                placeholder="Optional"
              />
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Notes / Customization Requests
              <textarea
                name="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Hotel category preference, senior citizens/kids, permit needs, add-on days…"
              />
            </label>
            {error && (
              <p role="alert" style={{ gridColumn: "1 / -1", margin: 0 }}>
                {error}
              </p>
            )}
            <div>
              <button type="submit" className="cta" disabled={busy}>
                {busy ? "Sending request…" : "Request Callback / Quote"}
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
