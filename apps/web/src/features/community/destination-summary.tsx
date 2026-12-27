import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Briefcase,
  Calendar,
  Compass,
  ExternalLink,
  Plane,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Users,
  Wallet,
} from "lucide-react";
import { formatInr, formatMonths } from "../agents/schema";
import type { NoteCategory } from "../knowledge";
import { Action } from "./controls";
import {
  getDestinationBackdropStyle,
  resolveDestinationPhotoVariant,
} from "./destination-photo";
import type { DestinationOverview, DestinationOverviewNote } from "./index";

export interface CommunityHeaderGroup {
  slug: string;
  name: string;
  description: string;
  rules: string;
  role: string | null;
  post_count?: number;
  members?: Array<{ count: number }>;
}

const CATEGORY_LABELS: Record<NoteCategory, string> = {
  permits: "Permits",
  scam_alert: "Heads-up",
  transport: "Transport",
  budget: "Budget",
  tips: "Local tip",
  stay: "Stay",
  itinerary: "Itinerary",
  food: "Food",
  general: "Overview",
};

function categoryBadgeStyle(category: NoteCategory): string {
  switch (category) {
    case "permits":
    case "scam_alert":
      return "border-[var(--alert-amber-border)] bg-[var(--alert-amber-bg)] text-[var(--alert-amber-ink)]";
    case "budget":
      return "border-[var(--badge-emerald-border)] bg-[var(--badge-emerald-bg)] text-[var(--badge-emerald-ink)]";
    case "transport":
      return "border-[var(--badge-sky-border)] bg-[var(--badge-sky-bg)] text-[var(--badge-sky-ink)]";
    default:
      return "border-[var(--line-strong)] bg-[var(--surface-2)] text-[var(--hint)]";
  }
}

function scopeText(scope: "person" | "couple" | "group"): string {
  if (scope === "couple") return "per couple";
  if (scope === "group") return "per group";
  return "per person";
}

function NoteHighlightsColumn({
  heading,
  badge,
  accentClass,
  notes,
}: {
  heading: string;
  badge: string;
  accentClass: string;
  notes: DestinationOverviewNote[];
}) {
  if (!notes.length) return null;
  return (
    <div className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-5 shadow-[0_4px_16px_rgba(18,63,54,0.05)]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
          {heading}
        </div>
        <span
          className={`pill rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${accentClass}`}
        >
          {badge}
        </span>
      </div>
      <ul className="m-0 list-none space-y-3 p-0">
        {notes.map((note) => (
          <li
            key={note.id}
            className="border-t border-[var(--line)]/70 pt-2.5 text-xs leading-relaxed text-[var(--ink)] first:border-t-0 first:pt-0"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${categoryBadgeStyle(note.category)}`}
              >
                {CATEGORY_LABELS[note.category]}
              </span>
              <span className="font-semibold text-[var(--ink)]">
                {note.title}
              </span>
            </div>
            <div className="mt-1 text-[var(--hint)]">{note.summary}</div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--hint)]">
              <span>{note.publisher}</span>
              <a
                href={note.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[var(--primary,var(--accent))] hover:text-[var(--accent-hover)] hover:underline"
              >
                Source
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Top destination summary hero rendered at the top of `/t/[slug]` for travel spot
 * subreddits, pairing an editorial photo banner and action controls with a floating
 * dark-forest `.hero-glass` metrics card, permit alert, knowledge base cards, and
 * verified partner packages.
 */
export function DestinationSummaryCard({
  group,
  overview,
  moderationNode,
}: {
  group: CommunityHeaderGroup;
  overview: DestinationOverview | null;
  moderationNode?: ReactNode;
}) {
  const placeName = overview?.name ?? group.name;
  const memberCount = group.members?.[0]?.count ?? 0;
  const postCount = group.post_count ?? 0;
  const bestMonthsText = overview?.bestMonths.length
    ? formatMonths(overview.bestMonths)
    : null;
  const topAirport = overview?.nearestAirports[0] ?? null;
  const topStation = overview?.nearestStations[0] ?? null;
  const officialHighlights = overview?.officialNotes.slice(0, 3) ?? [];
  const travellerHighlights = overview?.travellerNotes.slice(0, 4) ?? [];
  const hasNotes =
    officialHighlights.length > 0 || travellerHighlights.length > 0;
  const askQuery = `Plan a trip to ${placeName} with best routes, budget, and local tips`;
  const path = `communities/${group.slug}`;
  const photoVariant = resolveDestinationPhotoVariant(
    group.slug,
    overview?.state ?? placeName,
  );

  return (
    <section aria-label={`t/${group.name} summary`} className="mb-6 space-y-4">
      <div
        className={`feature-hero ${photoVariant} relative isolate overflow-hidden rounded-[24px] bg-[#123f36] text-white shadow-[0_16px_48px_rgba(8,40,31,0.20)]`}
      >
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
              "linear-gradient(95deg, rgba(5,33,25,0.92) 0%, rgba(5,33,25,0.72) 48%, rgba(5,33,25,0.34) 100%), linear-gradient(0deg, rgba(5,33,25,0.56), transparent 65%)",
          }}
        />

        <div className="relative z-10 grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(296px,376px)] lg:items-center lg:gap-8">
          <div className="min-w-0 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="pill inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#123f36]/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[1.3px] text-[#e8f7ee] backdrop-blur-md">
                <Compass className="h-3.5 w-3.5 text-[#b1e9d0]" />
                {overview ? "INDIA DESTINATION HUB" : "TRAVEL COMMUNITY"}
              </span>
              {overview?.state && (
                <span className="pill rounded-full border border-white/25 bg-white/12 px-2.5 py-1 text-xs font-semibold text-[#edf7f1] backdrop-blur-md">
                  {overview.state}
                </span>
              )}
              <span className="pill rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-[#def1e8] backdrop-blur-md">
                {postCount} {postCount === 1 ? "story" : "stories"}
              </span>
              <span className="pill inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-xs font-medium text-[#def1e8] backdrop-blur-md">
                <Users className="h-3 w-3" />
                {memberCount} {memberCount === 1 ? "member" : "members"}
              </span>
            </div>

            <h1 className="!m-0 !font-sans text-3xl font-extrabold tracking-tight !text-white sm:text-4xl lg:text-[42px] lg:leading-[1.1]">
              t/{group.name}
            </h1>

            <p className="!m-0 max-w-[540px] text-sm leading-relaxed !text-[#edf7f1] sm:text-[15px]">
              {overview?.summary || group.description}
            </p>
            {overview?.summary &&
              group.description &&
              overview.summary !== group.description && (
                <p className="!m-0 max-w-[540px] text-xs leading-relaxed !text-[#cde6d8]">
                  {group.description}
                </p>
              )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href={`/ask?q=${encodeURIComponent(askQuery)}`}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--ivory,#f7f8f2)] px-4 py-2.5 text-xs font-bold !text-[#123f36] shadow-[0_8px_24px_rgba(6,29,35,0.28)] transition hover:bg-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ask AI to plan {placeName}
              </Link>

              <Link
                href={`/packages?destination=${encodeURIComponent(placeName)}`}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/40 bg-white/15 px-4 py-2.5 text-xs font-bold !text-white backdrop-blur-md transition hover:bg-white/25"
              >
                <Briefcase className="h-3.5 w-3.5 text-[#b1e9d0]" />
                Browse Packages
              </Link>

              <Link
                href={`/posts/new?community=${group.slug}`}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-white/40 bg-white/15 px-4 py-2.5 text-xs font-bold !text-white backdrop-blur-md transition hover:bg-white/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Post
              </Link>

              {!["owner", "banned"].includes(group.role ?? "") && (
                <Action
                  path={`${path}/membership`}
                  method={group.role ? "DELETE" : "PUT"}
                  className="!rounded-2xl !border-white/40 !bg-white/15 !px-4 !py-2.5 !text-xs !font-bold !text-white backdrop-blur-md transition hover:!bg-white/25"
                >
                  {group.role ? "Leave" : "Join"}
                </Action>
              )}

              <Action
                path="me/relationships"
                body={{ kind: "mute", target: group.slug }}
                className="!rounded-2xl !border-white/25 !bg-transparent !px-3 !py-2.5 !text-xs !font-medium !text-[#d3ebdd] transition hover:!bg-white/10 hover:!text-white"
              >
                Mute
              </Action>
            </div>
          </div>

          <aside
            aria-label={`${placeName} essentials`}
            className="hero-glass relative grid gap-3 rounded-[28px] border border-white/45 p-5 text-white shadow-[0_24px_64px_rgba(6,29,35,0.42)] backdrop-blur-xl"
            style={{
              background:
                "linear-gradient(145deg, rgba(16,58,46,0.78), rgba(11,42,34,0.68))",
            }}
          >
            <div className="glass-heading flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#b1e9d0]" />
              <h2 className="!m-0 !font-sans text-base font-bold tracking-tight !text-white">
                {placeName} essentials
              </h2>
            </div>

            {overview ? (
              <>
                <div className="glass-metrics grid grid-cols-2 gap-2.5">
                  <div className="glass-inset rounded-2xl border border-white/25 bg-white/12 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#def1e8]">
                      <Calendar className="h-3.5 w-3.5 text-[#f8d789]" />
                      Best Months
                    </div>
                    <div className="mt-1 text-sm font-bold leading-snug text-white">
                      {bestMonthsText ?? "Year-round"}
                    </div>
                  </div>

                  <div className="glass-inset rounded-2xl border border-white/25 bg-white/12 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#def1e8]">
                      <Wallet className="h-3.5 w-3.5 text-[#b1e9d0]" />
                      Avg ₹/day
                    </div>
                    <div className="mt-1 text-sm font-bold leading-snug text-white">
                      {overview.avgDailyBudgetInr !== null
                        ? `₹${overview.avgDailyBudgetInr.toLocaleString("en-IN")}/day`
                        : "Varies by season"}
                    </div>
                  </div>

                  <div className="glass-inset rounded-2xl border border-white/25 bg-white/12 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#def1e8]">
                      <Plane className="h-3.5 w-3.5 text-[#93ddfd]" />
                      Nearest Airport
                    </div>
                    {topAirport ? (
                      <>
                        <div className="mt-1 text-xs font-bold leading-snug text-white">
                          {topAirport.code} · {topAirport.name}
                        </div>
                        {topAirport.distanceKm > 0 && (
                          <div className="mt-0.5 text-[11px] text-[#def1e8]">
                            {topAirport.distanceKm} km away
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="mt-1 text-xs font-medium text-[#def1e8]">
                        Check nearby hub
                      </div>
                    )}
                  </div>

                  <div className="glass-inset rounded-2xl border border-white/25 bg-white/12 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#def1e8]">
                      <TrainFront className="h-3.5 w-3.5 text-[#c7d2fe]" />
                      Nearest Railhead
                    </div>
                    {topStation ? (
                      <>
                        <div className="mt-1 text-xs font-bold leading-snug text-white">
                          {topStation.code} · {topStation.name}
                        </div>
                        {topStation.distanceKm > 0 && (
                          <div className="mt-0.5 text-[11px] text-[#def1e8]">
                            {topStation.distanceKm} km away
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="mt-1 text-xs font-medium text-[#def1e8]">
                        No direct railhead (fly or ferry)
                      </div>
                    )}
                  </div>
                </div>

                {overview.permitsRequired && (
                  <div
                    role="note"
                    className="rounded-2xl border border-[#f8d789]/55 bg-[#f8d789]/18 p-3 text-xs leading-relaxed text-[#fff5d6]"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-[#f8d789]">
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      Permit &amp; Entry Alert
                    </div>
                    <p className="!m-0 mt-1 text-xs leading-relaxed !text-[#fff5d6]">
                      {overview.permitsRequired}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="glass-metrics grid grid-cols-2 gap-2.5">
                <div className="glass-inset rounded-2xl border border-white/25 bg-white/12 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#def1e8]">
                    Stories
                  </div>
                  <div className="mt-1 text-lg font-bold text-white">
                    {postCount}
                  </div>
                </div>
                <div className="glass-inset rounded-2xl border border-white/25 bg-white/12 p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#def1e8]">
                    Members
                  </div>
                  <div className="mt-1 text-lg font-bold text-white">
                    {memberCount}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      {hasNotes && (
        <div className="space-y-2.5">
          <div className="px-1 text-xs font-bold uppercase tracking-wider text-[var(--hint)]">
            Knowledge Base &amp; Field Tips
          </div>
          <div
            className={`grid gap-4 ${officialHighlights.length && travellerHighlights.length ? "md:grid-cols-2" : ""}`}
          >
            <NoteHighlightsColumn
              heading="Official Guidance"
              badge="Verified Sources"
              accentClass="border-[var(--badge-sky-border)] bg-[var(--badge-sky-bg)] text-[var(--badge-sky-ink)]"
              notes={officialHighlights}
            />
            <NoteHighlightsColumn
              heading="Traveller Insights"
              badge="Field Reports"
              accentClass="border-[var(--badge-emerald-border)] bg-[var(--badge-emerald-bg)] text-[var(--badge-emerald-ink)]"
              notes={travellerHighlights}
            />
          </div>
        </div>
      )}

      {overview && overview.packages.length > 0 && (
        <div className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] p-5 shadow-[0_4px_16px_rgba(18,63,54,0.05)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--badge-teal-ink)]">
              <ShieldCheck className="h-4 w-4" />
              Verified Partner Packages
            </div>
            <Link
              href={`/packages?destination=${encodeURIComponent(placeName)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary,var(--accent))] hover:text-[var(--accent-hover)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {overview.packages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.slug}`}
                className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5 transition hover:border-[var(--primary,var(--line-strong))] hover:bg-[var(--paper)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="pill rounded-full bg-[var(--mint,var(--tint))] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                      {pkg.durationNights}N / {pkg.durationDays}D
                    </span>
                    <span className="truncate text-[11px] font-medium text-[var(--hint)]">
                      {pkg.agent.name}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-bold leading-snug text-[var(--ink)]">
                    {pkg.title}
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-[var(--line)] pt-2.5">
                  <span className="text-sm font-extrabold text-[var(--badge-emerald-ink)]">
                    {formatInr(pkg.priceInrMinor)}
                  </span>
                  <span className="text-[11px] text-[var(--hint)]">
                    {scopeText(pkg.priceScope)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {(group.rules || moderationNode) && (
        <div className="rounded-[20px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] px-5 py-3.5 text-xs text-[var(--hint)]">
          {group.rules && (
            <details className="!my-0 !border-0 !py-0">
              <summary className="cursor-pointer font-semibold text-[var(--ink)] hover:text-[var(--accent-hover)]">
                Community Guidelines
              </summary>
              <div className="mt-2 leading-relaxed text-[var(--hint)]">
                {group.rules}
              </div>
            </details>
          )}
          {moderationNode}
        </div>
      )}
    </section>
  );
}
