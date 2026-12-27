import Link from "next/link";
import type { ReactNode } from "react";
import {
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
      return "border-[var(--line-strong)] bg-[var(--paper)] text-[var(--hint)]";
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
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
          {heading}
        </div>
        <span
          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${accentClass}`}
        >
          {badge}
        </span>
      </div>
      <ul className="space-y-2.5">
        {notes.map((note) => (
          <li key={note.id} className="text-xs leading-relaxed text-[var(--ink)]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${categoryBadgeStyle(note.category)}`}
              >
                {CATEGORY_LABELS[note.category]}
              </span>
              <span className="font-semibold text-[var(--ink)]">{note.title}</span>
            </div>
            <div className="mt-1 text-[var(--hint)]">{note.summary}</div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--hint)]">
              <span>{note.publisher}</span>
              <a
                href={note.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline"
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
 * Top destination summary card rendered at the top of `/t/[slug]` for travel spot
 * subreddits, combining destination hub stats, permit alerts, official vs traveller
 * knowledge notes, quick actions, and verified partner packages.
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

  return (
    <section
      aria-label={`t/${group.name} summary`}
      className="mb-5 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 text-[var(--ink)] shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--badge-emerald-border)] bg-[var(--tint)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
              <Compass className="h-3.5 w-3.5" />
              {overview ? "Destination Guide" : "Community"}
            </span>
            {overview?.state && (
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink)]">
                {overview.state}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-0.5 text-xs text-[var(--hint)]">
              {postCount} {postCount === 1 ? "story" : "stories"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-0.5 text-xs text-[var(--hint)]">
              <Users className="h-3 w-3" />
              {memberCount} {memberCount === 1 ? "member" : "members"}
            </span>
          </div>

          <h1
            className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl"
            style={{ margin: "10px 0 6px" }}
          >
            t/{group.name}
          </h1>

          <div className="text-sm leading-relaxed text-[var(--ink)]">
            {overview?.summary || group.description}
          </div>
          {overview?.summary &&
            group.description &&
            overview.summary !== group.description && (
              <div className="mt-1.5 text-xs text-[var(--hint)]">
                {group.description}
              </div>
            )}
        </div>
      </div>

      {overview && (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {bestMonthsText && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--hint)]">
                <Calendar className="h-3.5 w-3.5 text-[var(--alert-amber-ink)]" />
                Best Months
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--ink)]">
                {bestMonthsText}
              </div>
            </div>
          )}

          {overview.avgDailyBudgetInr !== null && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--hint)]">
                <Wallet className="h-3.5 w-3.5 text-[var(--badge-emerald-ink)]" />
                Avg Daily Budget
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--ink)]">
                ₹{overview.avgDailyBudgetInr.toLocaleString("en-IN")}/day
              </div>
            </div>
          )}

          {topAirport && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--hint)]">
                <Plane className="h-3.5 w-3.5 text-[var(--badge-sky-ink)]" />
                Nearest Airport
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--ink)]">
                {topAirport.code} · {topAirport.name}
              </div>
              {topAirport.distanceKm > 0 && (
                <div className="mt-0.5 text-[11px] text-[var(--hint)]">
                  {topAirport.distanceKm} km away
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--hint)]">
              <TrainFront className="h-3.5 w-3.5 text-[var(--badge-indigo-ink)]" />
              Nearest Train Station
            </div>
            {topStation ? (
              <>
                <div className="mt-1 text-xs font-semibold text-[var(--ink)]">
                  {topStation.code} · {topStation.name}
                </div>
                {topStation.distanceKm > 0 && (
                  <div className="mt-0.5 text-[11px] text-[var(--hint)]">
                    {topStation.distanceKm} km away
                  </div>
                )}
              </>
            ) : (
              <div className="mt-1 text-xs font-medium text-[var(--hint)]">
                No direct railhead (fly or ferry)
              </div>
            )}
          </div>
        </div>
      )}

      {overview?.permitsRequired && (
        <div
          role="note"
          className="mt-4 rounded-xl border border-[var(--alert-amber-border)] bg-[var(--alert-amber-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--alert-amber-body)]"
        >
          <div className="flex items-center gap-2 font-bold text-[var(--alert-amber-ink)]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Permit &amp; Entry Alert
          </div>
          <div className="mt-1 text-[var(--alert-amber-body)]">
            {overview.permitsRequired}
          </div>
        </div>
      )}

      {hasNotes && (
        <div className="mt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--hint)]">
            Quick Travel Tips
          </div>
          <div
            className={`grid gap-3 ${officialHighlights.length && travellerHighlights.length ? "md:grid-cols-2" : ""}`}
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

      <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[var(--line)] pt-4">
        <Link
          href={`/ask?q=${encodeURIComponent(askQuery)}`}
          className="cta text-xs"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Ask AI to plan {placeName}
        </Link>

        <Link
          href={`/packages?destination=${encodeURIComponent(placeName)}`}
          className="btn-secondary text-xs"
        >
          <Briefcase className="h-3.5 w-3.5 text-[var(--badge-teal-ink)]" />
          Browse Packages
        </Link>

        <Link
          href={`/posts/new?community=${group.slug}`}
          className="btn-secondary text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          Create Post
        </Link>

        {!["owner", "banned"].includes(group.role ?? "") && (
          <Action
            path={`${path}/membership`}
            method={group.role ? "DELETE" : "PUT"}
            className="btn-secondary text-xs"
          >
            {group.role ? "Leave" : "Join"}
          </Action>
        )}

        <Action
          path="me/relationships"
          body={{ kind: "mute", target: group.slug }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-transparent px-3 py-2 text-xs font-medium text-[var(--hint)] transition hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
        >
          Mute
        </Action>
      </div>

      {overview && overview.packages.length > 0 && (
        <div className="mt-4 border-t border-[var(--line)] pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--badge-teal-ink)]">
              <ShieldCheck className="h-4 w-4" />
              Verified Travel Agent Packages
            </div>
            <Link
              href={`/packages?destination=${encodeURIComponent(placeName)}`}
              className="text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {overview.packages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.slug}`}
                className="flex flex-col justify-between rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3 transition hover:border-[var(--line-strong)]"
              >
                <div>
                  <div className="text-xs font-semibold leading-snug text-[var(--ink)]">
                    {pkg.title}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--hint)]">
                    {pkg.durationDays}D / {pkg.durationNights}N · {pkg.agent.name}
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2 border-t border-[var(--line)] pt-2">
                  <span className="text-xs font-bold text-[var(--badge-emerald-ink)]">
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

      {group.rules && (
        <details className="mt-4 border-t border-[var(--line)] pt-3 text-xs text-[var(--hint)]">
          <summary className="cursor-pointer font-semibold text-[var(--ink)] hover:text-[var(--accent-hover)]">
            Community Guidelines
          </summary>
          <div className="mt-2 leading-relaxed text-[var(--hint)]">
            {group.rules}
          </div>
        </details>
      )}

      {moderationNode}
    </section>
  );
}
