"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Plus, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "@/features/community/controls";
import {
  MONTH_SHORT,
  formatInr,
  toSlug,
  type AgentPackageWithAgent,
  type ItineraryDay,
  type PriceScope,
  type TravelAgent,
} from "./schema";

function splitCommaList(value: string): string[] {
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AdminPackagesView({
  initialAgents,
  initialPackages,
  isSiteAdmin,
}: {
  initialAgents: TravelAgent[];
  initialPackages: AgentPackageWithAgent[];
  isSiteAdmin: boolean;
}) {
  const [agents, setAgents] = useState<TravelAgent[]>(initialAgents);
  const [packages, setPackages] =
    useState<AgentPackageWithAgent[]>(initialPackages);

  // Agent onboarding form state
  const [agentName, setAgentName] = useState("");
  const [agentSlug, setAgentSlug] = useState("");
  const [agentSlugEdited, setAgentSlugEdited] = useState(false);
  const [agentCity, setAgentCity] = useState("");
  const [agentStates, setAgentStates] = useState("");
  const [agentVerified, setAgentVerified] = useState(true);
  const [agentWhatsapp, setAgentWhatsapp] = useState("");
  const [agentEmail, setAgentEmail] = useState("");
  const [agentWebsite, setAgentWebsite] = useState("");
  const [agentBio, setAgentBio] = useState("");
  const [agentBusy, setAgentBusy] = useState(false);
  const [agentError, setAgentError] = useState("");
  const [agentSuccess, setAgentSuccess] = useState("");

  // Package creation form state
  const [selectedAgentId, setSelectedAgentId] = useState(
    initialAgents[0]?.id ?? "",
  );
  const [pkgTitle, setPkgTitle] = useState("");
  const [pkgSlug, setPkgSlug] = useState("");
  const [pkgSlugEdited, setPkgSlugEdited] = useState(false);
  const [pkgDestination, setPkgDestination] = useState("");
  const [pkgStates, setPkgStates] = useState("");
  const [durationDays, setDurationDays] = useState("5");
  const [durationNights, setDurationNights] = useState("4");
  const [priceInr, setPriceInr] = useState("25000");
  const [priceScope, setPriceScope] = useState<PriceScope>("person");
  const [minPax, setMinPax] = useState("2");
  const [maxPax, setMaxPax] = useState("10");
  const [inclusionsText, setInclusionsText] = useState("");
  const [exclusionsText, setExclusionsText] = useState("");
  const [highlightsText, setHighlightsText] = useState("");
  const [bestMonths, setBestMonths] = useState<number[]>([3, 4, 5, 10, 11]);
  const [customizable, setCustomizable] = useState(true);
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([
    { day: 1, title: "", details: "" },
  ]);
  const [pkgBusy, setPkgBusy] = useState(false);
  const [pkgError, setPkgError] = useState("");
  const [pkgSuccess, setPkgSuccess] = useState("");

  function toggleMonth(month: number) {
    setBestMonths((prev) =>
      prev.includes(month)
        ? prev.filter((m) => m !== month)
        : [...prev, month].sort((a, b) => a - b),
    );
  }

  async function handleCreateAgent(e: FormEvent) {
    e.preventDefault();
    setAgentBusy(true);
    setAgentError("");
    setAgentSuccess("");
    try {
      const created = (await api("agents", "POST", {
        name: agentName,
        slug: agentSlug || toSlug(agentName),
        city: agentCity,
        statesCovered: splitCommaList(agentStates),
        verified: agentVerified,
        whatsapp: agentWhatsapp || undefined,
        email: agentEmail || undefined,
        website: agentWebsite || undefined,
        bio: agentBio,
      })) as TravelAgent;
      setAgents((prev) => [created, ...prev]);
      setSelectedAgentId(created.id);
      setAgentSuccess(`Onboarded ${created.name}.`);
      setAgentName("");
      setAgentSlug("");
      setAgentSlugEdited(false);
      setAgentCity("");
      setAgentStates("");
      setAgentWhatsapp("");
      setAgentEmail("");
      setAgentWebsite("");
      setAgentBio("");
    } catch (err) {
      setAgentError((err as Error).message);
    } finally {
      setAgentBusy(false);
    }
  }

  async function handleCreatePackage(e: FormEvent) {
    e.preventDefault();
    setPkgBusy(true);
    setPkgError("");
    setPkgSuccess("");
    const cleanedItinerary = itinerary.filter(
      (d) => d.title.trim() && d.details.trim(),
    );
    try {
      const created = (await api("packages", "POST", {
        agentId: selectedAgentId,
        title: pkgTitle,
        slug: pkgSlug || toSlug(pkgTitle),
        destination: pkgDestination,
        states: splitCommaList(pkgStates),
        durationDays: Number(durationDays),
        durationNights: Number(durationNights),
        priceInr: Number(priceInr),
        priceScope,
        minPax: Number(minPax),
        maxPax: Number(maxPax),
        inclusions: splitLines(inclusionsText),
        exclusions: splitLines(exclusionsText),
        highlights: splitLines(highlightsText),
        itinerarySummary: cleanedItinerary,
        bestMonths,
        customizable,
      })) as AgentPackageWithAgent;
      setPackages((prev) => [created, ...prev]);
      setPkgSuccess(`Published package "${created.title}".`);
      setPkgTitle("");
      setPkgSlug("");
      setPkgSlugEdited(false);
      setPkgDestination("");
      setPkgStates("");
      setInclusionsText("");
      setExclusionsText("");
      setHighlightsText("");
      setItinerary([{ day: 1, title: "", details: "" }]);
    } catch (err) {
      setPkgError((err as Error).message);
    } finally {
      setPkgBusy(false);
    }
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
          <h1>Travel Agent & Package Manager</h1>
          <p>
            Onboard verified partner agencies and publish packages with
            transparent INR pricing.
          </p>
        </div>
        <Link href="/packages" className="cta">
          Browse public catalog →
        </Link>
      </div>

      {isSiteAdmin && (
        <section className="box">
          <h2>Onboard Travel Agent</h2>
          <form className="fields" onSubmit={handleCreateAgent}>
            <label>
              Agency Name *
              <input
                required
                value={agentName}
                onChange={(e) => {
                  const next = e.target.value;
                  setAgentName(next);
                  if (!agentSlugEdited) setAgentSlug(toSlug(next));
                }}
                placeholder="e.g. Spiti Mountain Collective"
              />
            </label>
            <label>
              Slug *
              <input
                required
                value={agentSlug}
                onChange={(e) => {
                  setAgentSlug(e.target.value);
                  setAgentSlugEdited(true);
                }}
                placeholder="spiti-mountain-collective"
              />
            </label>
            <label>
              Base City *
              <input
                required
                value={agentCity}
                onChange={(e) => setAgentCity(e.target.value)}
                placeholder="Shimla"
              />
            </label>
            <label>
              States Covered (comma-separated) *
              <input
                required
                value={agentStates}
                onChange={(e) => setAgentStates(e.target.value)}
                placeholder="Himachal Pradesh, Ladakh"
              />
            </label>
            <label>
              WhatsApp
              <input
                value={agentWhatsapp}
                onChange={(e) => setAgentWhatsapp(e.target.value)}
                placeholder="+91-98160-00000"
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={agentEmail}
                onChange={(e) => setAgentEmail(e.target.value)}
                placeholder="trips@agency.in"
              />
            </label>
            <label>
              Website
              <input
                type="url"
                value={agentWebsite}
                onChange={(e) => setAgentWebsite(e.target.value)}
                placeholder="https://agency.in"
              />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={agentVerified}
                onChange={(e) => setAgentVerified(e.target.checked)}
              />
              Mark as Verified Partner
            </label>
            <label style={{ gridColumn: "1 / -1" }}>
              Bio
              <textarea
                value={agentBio}
                onChange={(e) => setAgentBio(e.target.value)}
                placeholder="Permit handling, fleet details, local homestay partnerships…"
              />
            </label>
            {agentError && (
              <p role="alert" style={{ gridColumn: "1 / -1", margin: 0 }}>
                {agentError}
              </p>
            )}
            {agentSuccess && (
              <p
                style={{
                  gridColumn: "1 / -1",
                  margin: 0,
                  color: "var(--accent)",
                  fontWeight: 600,
                }}
              >
                {agentSuccess}
              </p>
            )}
            <div>
              <button type="submit" className="cta" disabled={agentBusy}>
                {agentBusy ? "Saving agent…" : "Onboard Travel Agent"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="box">
        <h2>Add Travel Package</h2>
        {agents.length === 0 ? (
          <p>Onboard a travel agent above before adding a package.</p>
        ) : (
          <form className="fields" onSubmit={handleCreatePackage}>
            <label>
              Partner Agent *
              <select
                required
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                style={{ marginBottom: 0 }}
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.city})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Package Title *
              <input
                required
                value={pkgTitle}
                onChange={(e) => {
                  const next = e.target.value;
                  setPkgTitle(next);
                  if (!pkgSlugEdited) setPkgSlug(toSlug(next));
                }}
                placeholder="e.g. Zanskar & Leh Winter Circuit"
              />
            </label>
            <label>
              Slug *
              <input
                required
                value={pkgSlug}
                onChange={(e) => {
                  setPkgSlug(e.target.value);
                  setPkgSlugEdited(true);
                }}
                placeholder="zanskar-leh-winter-circuit"
              />
            </label>
            <label>
              Destination *
              <input
                required
                value={pkgDestination}
                onChange={(e) => setPkgDestination(e.target.value)}
                placeholder="Ladakh"
              />
            </label>
            <label>
              States (comma-separated) *
              <input
                required
                value={pkgStates}
                onChange={(e) => setPkgStates(e.target.value)}
                placeholder="Ladakh, Jammu and Kashmir"
              />
            </label>
            <label>
              Duration Days *
              <input
                required
                type="number"
                min={1}
                max={30}
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
              />
            </label>
            <label>
              Duration Nights *
              <input
                required
                type="number"
                min={0}
                max={29}
                value={durationNights}
                onChange={(e) => setDurationNights(e.target.value)}
              />
            </label>
            <label>
              Package Cost (INR ₹) *
              <input
                required
                type="number"
                min={0}
                step={100}
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
              />
            </label>
            <label>
              Price Scope *
              <select
                value={priceScope}
                onChange={(e) => setPriceScope(e.target.value as PriceScope)}
                style={{ marginBottom: 0 }}
              >
                <option value="person">Per person</option>
                <option value="couple">Per couple</option>
                <option value="group">Per group</option>
              </select>
            </label>
            <label>
              Min Travellers *
              <input
                required
                type="number"
                min={1}
                max={40}
                value={minPax}
                onChange={(e) => setMinPax(e.target.value)}
              />
            </label>
            <label>
              Max Travellers *
              <input
                required
                type="number"
                min={1}
                max={40}
                value={maxPax}
                onChange={(e) => setMaxPax(e.target.value)}
              />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={customizable}
                onChange={(e) => setCustomizable(e.target.checked)}
              />
              Customizable itinerary
            </label>

            <div style={{ gridColumn: "1 / -1" }}>
              <span style={{ fontWeight: 600, display: "block", marginBottom: 8 }}>
                Best Months
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {MONTH_SHORT.slice(1).map((label, idx) => {
                  const m = idx + 1;
                  const active = bestMonths.includes(m);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleMonth(m)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 999,
                        border: "1px solid var(--line-strong)",
                        background: active ? "var(--accent)" : "var(--surface-2)",
                        color: active ? "var(--accent-ink)" : "var(--ink)",
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label style={{ gridColumn: "1 / -1" }}>
              Highlights (one per line)
              <textarea
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="Gurudongmar Lake at 17,800 ft&#10;Hassle-free PAP permits included"
              />
            </label>
            <label>
              Inclusions (one per line)
              <textarea
                value={inclusionsText}
                onChange={(e) => setInclusionsText(e.target.value)}
                placeholder="5 nights twin-sharing stays&#10;Daily breakfast and dinner"
              />
            </label>
            <label>
              Exclusions (one per line)
              <textarea
                value={exclusionsText}
                onChange={(e) => setExclusionsText(e.target.value)}
                placeholder="Flights or trains&#10;Personal travel insurance"
              />
            </label>

            <div style={{ gridColumn: "1 / -1" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span style={{ fontWeight: 600 }}>Day-by-Day Itinerary</span>
                <button
                  type="button"
                  onClick={() =>
                    setItinerary((prev) => [
                      ...prev,
                      { day: prev.length + 1, title: "", details: "" },
                    ])
                  }
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "var(--tint)",
                    color: "var(--accent)",
                    padding: "6px 12px",
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  <Plus size={14} /> Add day
                </button>
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                {itinerary.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gap: 8,
                      gridTemplateColumns: "90px minmax(0, 1fr) auto",
                      alignItems: "start",
                      padding: 12,
                      background: "var(--cloud)",
                      borderRadius: 12,
                    }}
                  >
                    <input
                      type="number"
                      min={1}
                      max={30}
                      aria-label={`Day ${idx + 1} number`}
                      value={item.day}
                      onChange={(e) =>
                        setItinerary((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, day: Number(e.target.value) || 1 }
                              : row,
                          ),
                        )
                      }
                      style={{ marginTop: 0 }}
                    />
                    <div style={{ display: "grid", gap: 8 }}>
                      <input
                        placeholder={`Day ${item.day} title`}
                        value={item.title}
                        onChange={(e) =>
                          setItinerary((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, title: e.target.value } : row,
                            ),
                          )
                        }
                        style={{ marginTop: 0 }}
                      />
                      <textarea
                        placeholder="Day activities, drive time, stops…"
                        value={item.details}
                        onChange={(e) =>
                          setItinerary((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, details: e.target.value }
                                : row,
                            ),
                          )
                        }
                        style={{ marginTop: 0, minHeight: 64 }}
                      />
                    </div>
                    {itinerary.length > 1 && (
                      <button
                        type="button"
                        className="btn-secondary"
                        aria-label="Remove day"
                        onClick={() =>
                          setItinerary((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        style={{ padding: "8px 10px" }}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {pkgError && (
              <p role="alert" style={{ gridColumn: "1 / -1", margin: 0 }}>
                {pkgError}
              </p>
            )}
            {pkgSuccess && (
              <p
                style={{
                  gridColumn: "1 / -1",
                  margin: 0,
                  color: "var(--accent)",
                  fontWeight: 600,
                }}
              >
                {pkgSuccess}
              </p>
            )}
            <div>
              <button type="submit" className="cta" disabled={pkgBusy}>
                {pkgBusy ? "Publishing package…" : "Publish Package"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="box">
        <h2>Onboarded Agents ({agents.length})</h2>
        <div style={{ display: "grid", gap: 10 }}>
          {agents.map((a) => (
            <div
              key={a.id}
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
                <strong>{a.name}</strong> · {a.city}
                <div className="muted" style={{ fontSize: 13 }}>
                  Covers: {a.statesCovered.join(", ")}
                </div>
              </div>
              {a.verified && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "var(--tint)",
                    color: "var(--accent)",
                    padding: "4px 10px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 650,
                    alignSelf: "center",
                  }}
                >
                  <ShieldCheck size={13} />
                  Verified
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="box">
        <h2>Published Packages ({packages.length})</h2>
        <div style={{ display: "grid", gap: 10 }}>
          {packages.map((p) => (
            <div
              key={p.id}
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
                <Link href={`/packages/${p.slug}`} style={{ fontWeight: 650 }}>
                  {p.title}
                </Link>
                <div className="muted" style={{ fontSize: 13 }}>
                  {p.destination} · {p.durationDays}D/{p.durationNights}N ·{" "}
                  {p.agent.name}
                </div>
              </div>
              <strong style={{ alignSelf: "center" }}>
                {formatInr(p.priceInrMinor)} / {p.priceScope}
              </strong>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
