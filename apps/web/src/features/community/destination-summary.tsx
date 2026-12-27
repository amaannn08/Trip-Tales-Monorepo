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
      return "border-amber-500/40 bg-amber-500/15 text-amber-300";
    case "budget":
      return "border-emerald-500/40 bg-emerald-500/15 text-emerald-300";
    case "transport":
      return "border-sky-500/40 bg-sky-500/15 text-sky-300";
    default:
      return "border-zinc-700 bg-zinc-800/80 text-zinc-300";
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
    <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/60 p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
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
          <li key={note.id} className="text-xs leading-relaxed text-zinc-300">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${categoryBadgeStyle(note.category)}`}
              >
                {CATEGORY_LABELS[note.category]}
              </span>
              <span className="font-semibold text-zinc-100">{note.title}</span>
            </div>
            <div className="mt-1 text-zinc-400">{note.summary}</div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
              <span>{note.publisher}</span>
              <a
                href={note.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-orange-400 hover:underline"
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
      className="mb-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-zinc-100 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/15 px-2.5 py-0.5 text-xs font-semibold text-orange-300">
              <Compass className="h-3.5 w-3.5" />
              {overview ? "Destination Guide" : "Community"}
            </span>
            {overview?.state && (
              <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
                {overview.state}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-xs text-zinc-400">
              {postCount} {postCount === 1 ? "story" : "stories"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-xs text-zinc-400">
              <Users className="h-3 w-3" />
              {memberCount} {memberCount === 1 ? "member" : "members"}
            </span>
          </div>

          <h1
            className="mt-2.5 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl"
            style={{ margin: "10px 0 6px", color: "#fafafa" }}
          >
            t/{group.name}
          </h1>

          <div className="text-sm leading-relaxed text-zinc-300">
            {overview?.summary || group.description}
          </div>
          {overview?.summary &&
            group.description &&
            overview.summary !== group.description && (
              <div className="mt-1.5 text-xs text-zinc-400">
                {group.description}
              </div>
            )}
        </div>
      </div>

      {overview && (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {bestMonthsText && (
            <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <Calendar className="h-3.5 w-3.5 text-orange-400" />
                Best Months
              </div>
              <div className="mt-1 text-xs font-semibold text-zinc-100">
                {bestMonthsText}
              </div>
            </div>
          )}

          {overview.avgDailyBudgetInr !== null && (
            <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                Avg Daily Budget
              </div>
              <div className="mt-1 text-xs font-semibold text-zinc-100">
                ₹{overview.avgDailyBudgetInr.toLocaleString("en-IN")}/day
              </div>
            </div>
          )}

          {topAirport && (
            <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <Plane className="h-3.5 w-3.5 text-sky-400" />
                Nearest Airport
              </div>
              <div className="mt-1 text-xs font-semibold text-zinc-100">
                {topAirport.code} · {topAirport.name}
              </div>
              {topAirport.distanceKm > 0 && (
                <div className="mt-0.5 text-[11px] text-zinc-400">
                  {topAirport.distanceKm} km away
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/70 px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <TrainFront className="h-3.5 w-3.5 text-violet-400" />
              Nearest Train Station
            </div>
            {topStation ? (
              <>
                <div className="mt-1 text-xs font-semibold text-zinc-100">
                  {topStation.code} · {topStation.name}
                </div>
                {topStation.distanceKm > 0 && (
                  <div className="mt-0.5 text-[11px] text-zinc-400">
                    {topStation.distanceKm} km away
                  </div>
                )}
              </>
            ) : (
              <div className="mt-1 text-xs font-medium text-zinc-400">
                No direct railhead (fly or ferry)
              </div>
            )}
          </div>
        </div>
      )}

      {overview?.permitsRequired && (
        <div
          role="note"
          className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-3 text-xs leading-relaxed text-amber-100"
        >
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Permit &amp; Entry Alert
          </div>
          <div className="mt-1 text-amber-100/90">
            {overview.permitsRequired}
          </div>
        </div>
      )}

      {hasNotes && (
        <div className="mt-4">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
            Quick Travel Tips
          </div>
          <div
            className={`grid gap-3 ${officialHighlights.length && travellerHighlights.length ? "md:grid-cols-2" : ""}`}
          >
            <NoteHighlightsColumn
              heading="Official Guidance"
              badge="Verified Sources"
              accentClass="border-sky-500/40 bg-sky-500/15 text-sky-300"
              notes={officialHighlights}
            />
            <NoteHighlightsColumn
              heading="Traveller Insights"
              badge="Field Reports"
              accentClass="border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              notes={travellerHighlights}
            />
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-zinc-800/80 pt-4">
        <Link
          href={`/ask?q=${encodeURIComponent(askQuery)}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-orange-400"
          style={{ color: "#09090b" }}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Ask AI to plan {placeName}
        </Link>

        <Link
          href={`/packages?destination=${encodeURIComponent(placeName)}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
        >
          <Briefcase className="h-3.5 w-3.5 text-teal-400" />
          Browse Packages
        </Link>

        <Link
          href={`/posts/new?community=${group.slug}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Create Post
        </Link>

        {!["owner", "banned"].includes(group.role ?? "") && (
          <Action
            path={`${path}/membership`}
            method={group.role ? "DELETE" : "PUT"}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition hover:border-orange-500/60"
          >
            {group.role ? "Leave" : "Join"}
          </Action>
        )}

        <Action
          path="me/relationships"
          body={{ kind: "mute", target: group.slug }}
          className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-transparent px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
        >
          Mute
        </Action>
      </div>

      {overview && overview.packages.length > 0 && (
        <div className="mt-4 border-t border-zinc-800/80 pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-300">
              <ShieldCheck className="h-4 w-4" />
              Verified Travel Agent Packages
            </div>
            <Link
              href={`/packages?destination=${encodeURIComponent(placeName)}`}
              className="text-xs font-semibold text-orange-400 hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {overview.packages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.slug}`}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/75 p-3 transition hover:border-teal-500/50"
              >
                <div>
                  <div className="text-xs font-semibold leading-snug text-zinc-100">
                    {pkg.title}
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-400">
                    {pkg.durationDays}D / {pkg.durationNights}N · {pkg.agent.name}
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2 border-t border-zinc-800/80 pt-2">
                  <span className="text-xs font-bold text-emerald-300">
                    {formatInr(pkg.priceInrMinor)}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {scopeText(pkg.priceScope)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {group.rules && (
        <details className="mt-4 border-t border-zinc-800/80 pt-3 text-xs text-zinc-400">
          <summary className="cursor-pointer font-semibold text-zinc-300 hover:text-zinc-100">
            Community Guidelines
          </summary>
          <div className="mt-2 leading-relaxed text-zinc-400">
            {group.rules}
          </div>
        </details>
      )}

      {moderationNode}
    </section>
  );
}
