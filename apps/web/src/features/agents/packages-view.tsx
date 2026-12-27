"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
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
  getDestinationBackdropStyle,
  resolveDestinationPhotoVariant,
} from "@/features/community/destination-photo";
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
    <div className="space-y-5">
      <div className="sectionhead flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="!mb-1">Verified Indian Travel Packages</h1>
          <p className="sub !m-0 max-w-[660px] text-sm text-[var(--hint)]">
            Handpicked circuits from vetted local operators across Sikkim,
            Meghalaya, Ladakh, Spiti, Kashmir, Kerala, Goa, and more.
          </p>
        </div>
        <Link
          href="/admin/packages"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--primary,var(--accent))] hover:text-[var(--primary,var(--accent-hover))]"
        >
          Partner / Admin Portal →
        </Link>
      </div>

      <form
        className="rich fields !m-0 rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-4 shadow-[0_8px_32px_rgba(18,63,54,0.06)] sm:p-5"
        onSubmit={handleSubmit}
      >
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
            className="!mb-0"
          >
            <option value="">Any month</option>
            {MONTH_SHORT.slice(1).map((label, idx) => (
              <option key={label} value={String(idx + 1)}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            className="cta !rounded-2xl !bg-[var(--primary,var(--accent))] !px-5 !py-2.5 !text-xs !font-bold !text-white shadow-sm"
            disabled={busy}
          >
            {busy ? "Filtering…" : "Find packages"}
          </button>
          <button
            type="button"
            className="btn-secondary !rounded-2xl !px-4 !py-2.5 !text-xs"
            onClick={handleReset}
            disabled={busy}
          >
            Reset
          </button>
        </div>
      </form>

      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-[var(--alert-amber-border)] bg-[var(--alert-amber-bg)] px-4 py-3 text-xs font-medium text-[var(--alert-amber-ink)]"
        >
          {error}
        </p>
      )}

      {userInquiries.length > 0 && (
        <details className="!my-0 rounded-[20px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] px-5 py-3.5 shadow-xs">
          <summary className="text-sm font-bold text-[var(--ink)]">
            Your quote requests ({userInquiries.length})
          </summary>
          <div className="mt-3 grid gap-3">
            {userInquiries.map((inq) => (
              <div
                key={inq.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5"
              >
                <div>
                  {inq.package ? (
                    <Link
                      href={`/packages/${inq.package.slug}`}
                      className="text-sm font-semibold text-[var(--ink)] hover:text-[var(--primary,var(--accent-hover))]"
                    >
                      {inq.package.title}
                    </Link>
                  ) : (
                    <strong className="text-sm">Package inquiry</strong>
                  )}
                  <div className="text-xs text-[var(--hint)]">
                    From {inq.originCity} · {inq.pax} travellers
                    {inq.travelStart ? ` · Start ${inq.travelStart}` : ""}
                    {inq.agent ? ` · ${inq.agent.name}` : ""}
                  </div>
                </div>
                <span className="pill rounded-full bg-[var(--mint,var(--tint))] px-3 py-1 text-xs font-semibold capitalize text-[var(--badge-emerald-ink)]">
                  {inq.status}
                </span>
              </div>
            ))}
          </div>
        </details>
      )}

      {packages.length === 0 ? (
        <div className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-9 text-center shadow-sm">
          <h2 className="!mt-0">No packages match those filters</h2>
          <p className="mx-auto max-w-[460px] text-sm text-[var(--hint)]">
            Try widening your budget, removing the month filter, or searching a
            broader state name.
          </p>
          <div className="mt-4">
            <button
              type="button"
              className="cta !rounded-2xl !bg-[var(--primary,var(--accent))] !text-white"
              onClick={handleReset}
            >
              Show all packages
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {packages.map((pkg) => {
            const photoVariant = resolveDestinationPhotoVariant(
              pkg.destination,
              pkg.states.join(" "),
            );
            return (
              <article
                key={pkg.id}
                className="package card !m-0 flex flex-col justify-between overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] !p-0 text-[var(--ink)] shadow-[0_8px_32px_rgba(18,63,54,0.07)] transition hover:border-[var(--line-strong)]"
              >
                <div>
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="relative block h-[176px] w-full overflow-hidden bg-[#123f36]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={getDestinationBackdropStyle(photoVariant, "card")}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(8,36,28,0.22) 0%, rgba(8,36,28,0.72) 100%)",
                      }}
                    />
                    <div className="relative z-10 flex h-full flex-col justify-between p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {pkg.agent.verified ? (
                          <span className="pill inline-flex items-center gap-1 rounded-full border border-white/35 bg-[#123f36]/80 px-2.5 py-1 text-[11px] font-bold text-[#e8f7ee] backdrop-blur-md">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#b1e9d0]" />
                            Verified Partner
                          </span>
                        ) : (
                          <span className="pill rounded-full border border-white/25 bg-[#123f36]/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                            Local Operator
                          </span>
                        )}
                        <span className="pill rounded-full border border-white/30 bg-white/18 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                          {pkg.durationNights}N / {pkg.durationDays}D
                        </span>
                      </div>

                      <span className="pill inline-flex w-fit items-center gap-1 rounded-xl border border-white/30 bg-[#123f36]/75 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
                        <MapPin className="h-3.5 w-3.5 text-[#b1e9d0]" />
                        {pkg.destination}
                      </span>
                    </div>
                  </Link>

                  <div className="body space-y-3.5 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--hint)]">
                        {pkg.agent.name}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 font-semibold text-[var(--ink)]">
                        <Star className="h-3 w-3 fill-current text-amber-500" />
                        {pkg.agent.ratingAvg.toFixed(1)}
                      </span>
                    </div>

                    <h2 className="!m-0 text-lg font-extrabold leading-snug tracking-tight text-[var(--ink)]">
                      <Link
                        href={`/packages/${pkg.slug}`}
                        className="hover:text-[var(--primary,var(--accent-hover))]"
                      >
                        {pkg.title}
                      </Link>
                    </h2>

                    <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5">
                      <div className="price">
                        <strong className="text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                          {formatInr(pkg.priceInrMinor)}
                        </strong>{" "}
                        <small className="text-xs font-medium text-[var(--hint)]">
                          {scopeLabel(pkg.priceScope)}
                        </small>
                      </div>
                      <span className="text-xs font-medium text-[var(--hint)]">
                        {pkg.minPax}–{pkg.maxPax} pax
                      </span>
                    </div>

                    {pkg.highlights.length > 0 && (
                      <ul className="!m-0 grid list-none gap-1.5 !p-0 text-[13px] text-[var(--ink)]">
                        {pkg.highlights.slice(0, 4).map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary,var(--accent))]" />
                            <span className="leading-snug">{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {pkg.bestMonths.length > 0 && (
                      <div className="text-xs text-[var(--hint)]">
                        Best months: {formatMonths(pkg.bestMonths)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] px-5 py-3.5">
                  <span className="text-xs font-medium text-[var(--hint)]">
                    {pkg.customizable ? "Customizable" : "Fixed departure"}
                  </span>
                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="cta inline-flex items-center gap-1.5 !rounded-2xl !bg-[var(--primary,var(--accent))] !px-4 !py-2 !text-xs !font-bold !text-white shadow-sm transition hover:!brightness-95"
                  >
                    View package
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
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
  const photoVariant = resolveDestinationPhotoVariant(
    pkg.destination,
    pkg.states.join(" "),
  );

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
    <div className="space-y-5">
      <div>
        <Link
          href="/packages"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--hint)] hover:text-[var(--ink)]"
        >
          ← All verified packages
        </Link>
      </div>

      <section className="overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] shadow-[0_8px_32px_rgba(18,63,54,0.08)]">
        <div className="relative isolate overflow-hidden bg-[#123f36] p-6 text-white sm:p-8">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 ${
              photoVariant === "unknown"
                ? ""
                : "bg-[length:auto_200%] sm:bg-[length:200%_auto]"
            }`}
            style={getDestinationBackdropStyle(photoVariant, "hero")}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(95deg, rgba(5,33,25,0.90) 0%, rgba(5,33,25,0.68) 55%, rgba(5,33,25,0.35) 100%)",
            }}
          />
          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-[#123f36]/80 px-3 py-1 text-xs font-bold text-[#e8f7ee] backdrop-blur-md">
                <MapPin className="h-3.5 w-3.5 text-[#b1e9d0]" />
                {pkg.destination}
                {pkg.states.length > 0 ? ` · ${pkg.states.join(", ")}` : ""}
              </span>
              <span className="pill inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                <Clock className="h-3.5 w-3.5" />
                {pkg.durationNights}N / {pkg.durationDays}D
              </span>
              {pkg.customizable && (
                <span className="pill inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold text-[#e2f2e9] backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5" />
                  Customizable
                </span>
              )}
            </div>
            <h1 className="!m-0 !font-sans text-2xl font-extrabold tracking-tight !text-white sm:text-3xl">
              {pkg.title}
            </h1>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="facts grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="fact rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
              <div className="sub text-xs font-medium text-[var(--hint)]">
                Package price
              </div>
              <strong className="mt-1 block text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                {formatInr(pkg.priceInrMinor)}
              </strong>
              <span className="text-xs text-[var(--hint)]">
                {scopeLabel(pkg.priceScope)}
              </span>
            </div>

            <div className="fact rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
              <div className="sub flex items-center gap-1.5 text-xs font-medium text-[var(--hint)]">
                <Users className="h-3.5 w-3.5" />
                Group &amp; duration
              </div>
              <strong className="mt-1 block text-lg font-bold text-[var(--ink)]">
                {pkg.minPax}–{pkg.maxPax} travellers
              </strong>
              <span className="text-xs text-[var(--hint)]">
                {pkg.durationDays} Days / {pkg.durationNights} Nights
              </span>
            </div>

            <div className="fact rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
              <div className="sub flex items-center gap-1.5 text-xs font-medium text-[var(--hint)]">
                <Calendar className="h-3.5 w-3.5" />
                Best season
              </div>
              <strong className="mt-1 block text-lg font-bold text-[var(--ink)]">
                {pkg.bestMonths.length
                  ? formatMonths(pkg.bestMonths)
                  : "Year-round"}
              </strong>
              <span className="text-xs text-[var(--hint)]">
                {pkg.agent.name}
              </span>
            </div>
          </div>

          {pkg.highlights.length > 0 && (
            <div>
              <h2 className="!mt-0 !mb-3 text-base font-bold text-[var(--ink)]">
                Trip highlights
              </h2>
              <ul className="!m-0 grid list-none gap-2 !p-0 sm:grid-cols-2">
                {pkg.highlights.map((h) => (
                  <li
                    key={h}
                    className="flex items-start gap-2 rounded-xl border border-[var(--line)]/70 bg-[var(--surface-2)]/60 px-3 py-2 text-sm text-[var(--ink)]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary,var(--accent))]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {pkg.itinerarySummary.length > 0 && (
        <section className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-5 shadow-sm sm:p-6">
          <h2 className="!mt-0 !mb-4 text-lg font-bold text-[var(--ink)]">
            Day-by-day itinerary
          </h2>
          <div className="timeline grid gap-4">
            {pkg.itinerarySummary.map((day) => (
              <div
                key={`${day.day}-${day.title}`}
                className="day flex items-start gap-3.5"
              >
                <span className="daynum grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--mint,var(--tint))] text-sm font-extrabold text-[var(--ink)]">
                  D{day.day}
                </span>
                <div className="content min-w-0 flex-1 border-b border-[var(--line)]/70 pb-3.5 last:border-b-0 last:pb-0">
                  <h3 className="!m-0 !normal-case !tracking-tight text-sm font-bold !text-[var(--ink)]">
                    {day.title}
                  </h3>
                  <p className="!m-0 mt-1 text-sm leading-relaxed text-[var(--hint)]">
                    {day.details}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-5 shadow-sm sm:p-6">
          <h2 className="!mt-0 !mb-3 text-base font-bold text-[var(--ink)]">
            Inclusions
          </h2>
          <ul className="!m-0 grid list-none gap-2.5 !p-0 text-sm">
            {pkg.inclusions.map((inc) => (
              <li key={inc} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary,var(--accent))]" />
                <span>{inc}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-5 shadow-sm sm:p-6">
          <h2 className="!mt-0 !mb-3 text-base font-bold text-[var(--ink)]">
            Exclusions
          </h2>
          <ul className="!m-0 grid list-none gap-2.5 !p-0 text-sm">
            {pkg.exclusions.map((exc) => (
              <li key={exc} className="flex items-start gap-2.5">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger-text)]" />
                <span>{exc}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="!m-0 text-lg font-bold text-[var(--ink)]">
              {pkg.agent.name}
            </h2>
            {pkg.agent.verified && (
              <span className="pill inline-flex items-center gap-1 rounded-full bg-[var(--mint,var(--tint))] px-2.5 py-1 text-xs font-semibold text-[var(--badge-emerald-ink)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Partner
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--ink)]">
            <Star className="h-4 w-4 fill-current text-amber-500" />
            <strong>{pkg.agent.ratingAvg.toFixed(1)}</strong>
            <span className="text-[var(--hint)]">/ 5.0</span>
          </span>
        </div>

        <p className="!m-0 mt-2.5 text-sm text-[var(--hint)]">
          Based in <strong className="text-[var(--ink)]">{pkg.agent.city}</strong>{" "}
          · Covers {pkg.agent.statesCovered.join(", ")}
        </p>
        {pkg.agent.bio && (
          <p className="!m-0 mt-2 text-sm leading-relaxed text-[var(--ink)]">
            {pkg.agent.bio}
          </p>
        )}

        <div className="mt-3.5 flex flex-wrap gap-4 text-sm text-[var(--ink)]">
          {pkg.agent.whatsapp && (
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-[var(--primary,var(--accent))]" />
              WhatsApp: {pkg.agent.whatsapp}
            </span>
          )}
          {pkg.agent.email && (
            <a
              href={`mailto:${pkg.agent.email}`}
              className="inline-flex items-center gap-1.5 hover:underline"
            >
              <Mail className="h-4 w-4 text-[var(--primary,var(--accent))]" />
              {pkg.agent.email}
            </a>
          )}
          {websiteHref && (
            <a
              href={websiteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:underline"
            >
              <Globe className="h-4 w-4 text-[var(--primary,var(--accent))]" />
              Website ↗
            </a>
          )}
        </div>
      </section>

      <section
        id="request-quote"
        className="rounded-[24px] border border-[var(--line)] bg-[var(--glass-base,var(--paper))] p-5 shadow-[0_8px_32px_rgba(18,63,54,0.08)] backdrop-blur-xl sm:p-6"
      >
        <h2 className="!mt-0 !mb-1.5 text-lg font-bold text-[var(--ink)]">
          Request Callback / Quote
        </h2>
        <p className="!m-0 text-sm text-[var(--hint)]">
          Share your departure city and travel window. {pkg.agent.name} will
          respond with availability and a customized quote.
        </p>

        {!isSignedIn ? (
          <div className="mt-4">
            <Link
              href={`/login?next=${encodeURIComponent(`/packages/${pkg.slug}`)}`}
              className="cta !rounded-2xl !bg-[var(--primary,var(--accent))] !text-white"
            >
              Sign in to request a quote
            </Link>
          </div>
        ) : submittedId ? (
          <div className="mt-4 rounded-2xl border border-[var(--badge-emerald-border)] bg-[var(--mint,var(--tint))] p-4 text-[var(--badge-emerald-ink)]">
            <strong>Quote request sent!</strong>
            <div className="mt-1.5 text-sm">
              Reference ID: <code>{submittedId}</code>. You can track your
              request status on the{" "}
              <Link href="/packages" className="font-semibold underline">
                packages page
              </Link>
              .
            </div>
          </div>
        ) : (
          <form className="fields !mb-0 mt-4" onSubmit={submitInquiry}>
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
            <label className="col-span-full">
              Notes / Customization Requests
              <textarea
                name="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Hotel category preference, senior citizens/kids, permit needs, add-on days…"
              />
            </label>
            {error && (
              <p role="alert" className="col-span-full !m-0 text-sm text-[var(--danger-text)]">
                {error}
              </p>
            )}
            <div>
              <button
                type="submit"
                className="cta !rounded-2xl !bg-[var(--primary,var(--accent))] !px-5 !py-2.5 !text-sm !font-bold !text-white shadow-sm"
                disabled={busy}
              >
                {busy ? "Sending request…" : "Request Callback / Quote"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
