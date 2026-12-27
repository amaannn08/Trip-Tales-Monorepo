"use client";

import { useState, useRef, useEffect, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  MapPin,
  Menu,
  MessageSquare,
  PackageCheck,
  Pencil,
  Plane,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  TrainFront,
  Trash2,
  X,
} from "lucide-react";
import { TripTalesMark } from "@/shared/ui/logo";
import { api } from "../community/controls";
import type {
  AgentPackagesCard,
  ChatCard,
  FlightsCard,
  ItineraryActionCard,
  PermitAlertCard,
  TrainsCard,
} from "./cards";
import { MarkdownContent } from "./markdown";

type ConversationSummary = {
  id: string;
  title: string;
};

type MessageSource = {
  title: string;
  id: string;
  url?: string;
  sourceType?: "official" | "traveller_report";
};

type Message = {
  role: string;
  body: string;
  id: string;
  feedback?: number | null;
  cards?: ChatCard[];
  sources?: {
    tools: string[];
    stories: MessageSource[];
  };
};

const STARTER_PROMPTS = [
  {
    tag: "Permits & Circuit",
    prompt:
      "5-day Sikkim circuit from Delhi (Gangtok, Nathula, Lachung & Pelling)",
    icon: Compass,
  },
  {
    tag: "Budget & Nature",
    prompt: "4-day Meghalaya trip from Kolkata under ₹18k",
    icon: Sparkles,
  },
  {
    tag: "High Altitude",
    prompt: "6-day Ladakh itinerary with acclimatization & permits",
    icon: MapPin,
  },
  {
    tag: "Coast & Transit",
    prompt: "3-day South & North Goa split from Mumbai",
    icon: Plane,
  },
] as const;

function safeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function formatInrMinor(amountMinor: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amountMinor / 100));
}

function scopeText(scope: string): string {
  if (scope === "couple") return "per couple";
  if (scope === "group") return "per group";
  if (scope === "room") return "per room";
  return "per person";
}

function PermitAlertCardView({ card }: { card: PermitAlertCard }) {
  return (
    <div className="rich rounded-[24px] border border-[var(--alert-amber-border)] bg-[var(--alert-amber-bg)] p-4 sm:p-5 text-[var(--alert-amber-body)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--alert-amber-ink)] font-semibold text-sm">
          <AlertTriangle size={16} />
          <span>Permit &amp; Season Alert · {card.destination}</span>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="pill rounded-full bg-[var(--paper)] px-2.5 py-1 text-[var(--alert-amber-ink)] border border-[var(--alert-amber-border)] font-medium">
            Best: {card.bestMonths}
          </span>
          <span className="pill rounded-full bg-[var(--paper)] px-2.5 py-1 text-[var(--ink)] border border-[var(--line)] font-medium">
            ~₹{card.avgDailyBudgetInr.toLocaleString("en-IN")}/day
          </span>
        </div>
      </div>
      <p className="mt-2 mb-0 text-sm text-[var(--alert-amber-body)] leading-relaxed">
        {card.permits}
      </p>
    </div>
  );
}

function TransitOffersList({
  offers,
}: {
  offers: FlightsCard["offers"] | TrainsCard["offers"];
}) {
  if (offers.length === 0) return null;
  return (
    <div className="mt-3 space-y-2">
      {offers.map((offer) => {
        const href = safeExternalUrl(offer.url);
        return (
          <div
            key={offer.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5 text-sm"
          >
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-[var(--ink)]">{offer.title}</div>
              <div className="text-xs text-[var(--hint)] mt-0.5">
                {offer.details} · {offer.provider}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {offer.amountMinor > 0 && (
                <span className="font-semibold text-[var(--badge-emerald-ink)]">
                  {formatInrMinor(offer.amountMinor)}{" "}
                  <span className="text-xs font-normal text-[var(--hint)]">
                    {scopeText(offer.scope)}
                  </span>
                </span>
              )}
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-3)] hover:border-[var(--line-strong)]"
                >
                  Check <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DeepLinkRow({
  deepLinks,
  accentClass,
}: {
  deepLinks: FlightsCard["deepLinks"] | TrainsCard["deepLinks"];
  accentClass: string;
}) {
  if (deepLinks.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {deepLinks.map((link) => {
        const href = safeExternalUrl(link.url);
        if (!href) return null;
        return (
          <a
            key={link.provider + link.url}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${accentClass}`}
          >
            <span>{link.provider}</span>
            <ArrowUpRight size={13} />
          </a>
        );
      })}
    </div>
  );
}

function FlightsCardView({ card }: { card: FlightsCard }) {
  return (
    <div className="rich rounded-[24px] border border-[var(--badge-sky-border)] bg-[var(--glass-raised,var(--surface-2))] p-4 sm:p-5 text-[var(--ink)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--badge-sky-ink)] font-semibold text-sm">
          <Plane size={16} />
          <span>
            Flights · {card.origin} → {card.destination}
          </span>
        </div>
        {(card.originCode || card.destCode) && (
          <span className="pill rounded-full bg-[var(--badge-sky-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--badge-sky-ink)] border border-[var(--badge-sky-border)]">
            {card.originCode ?? "?"} → {card.destCode ?? "?"}
          </span>
        )}
      </div>
      {card.guidance && (
        <p className="mt-2 mb-0 text-xs text-[var(--hint)] leading-relaxed">
          {card.guidance}
        </p>
      )}
      <TransitOffersList offers={card.offers} />
      <DeepLinkRow
        deepLinks={card.deepLinks}
        accentClass="border-[var(--badge-sky-border)] bg-[var(--badge-sky-bg)] text-[var(--badge-sky-ink)] hover:bg-[var(--paper)]"
      />
    </div>
  );
}

function TrainsCardView({ card }: { card: TrainsCard }) {
  return (
    <div className="rich rounded-[24px] border border-[var(--badge-emerald-border)] bg-[var(--glass-raised,var(--surface-2))] p-4 sm:p-5 text-[var(--ink)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--badge-emerald-ink)] font-semibold text-sm">
          <TrainFront size={16} />
          <span>
            Trains · {card.origin} → {card.destination}
          </span>
        </div>
        {(card.originCode || card.destCode) && (
          <span className="pill rounded-full bg-[var(--badge-emerald-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--badge-emerald-ink)] border border-[var(--badge-emerald-border)]">
            {card.originCode ?? "?"} → {card.destCode ?? "?"}
          </span>
        )}
      </div>
      {card.guidance && (
        <p className="mt-2 mb-0 text-xs text-[var(--hint)] leading-relaxed">
          {card.guidance}
        </p>
      )}
      <TransitOffersList offers={card.offers} />
      <DeepLinkRow
        deepLinks={card.deepLinks}
        accentClass="border-[var(--badge-emerald-border)] bg-[var(--badge-emerald-bg)] text-[var(--badge-emerald-ink)] hover:bg-[var(--paper)]"
      />
    </div>
  );
}

function AgentPackagesCardView({ card }: { card: AgentPackagesCard }) {
  return (
    <div className="rich rounded-[24px] border border-[var(--badge-teal-border)] bg-[var(--glass-raised,var(--surface-2))] p-4 sm:p-5 text-[var(--ink)] shadow-xs">
      <div className="flex items-center justify-between gap-2 text-[var(--badge-teal-ink)] font-semibold text-sm">
        <div className="flex items-center gap-2">
          <PackageCheck size={16} />
          <span>Partner Packages · {card.destination}</span>
        </div>
        <Link
          href={`/packages?destination=${encodeURIComponent(card.destination)}`}
          className="text-xs text-[var(--badge-teal-ink)] hover:underline"
        >
          Browse all →
        </Link>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {card.packages.map((pkg) => (
          <Link
            key={pkg.id}
            href={`/packages/${pkg.slug}`}
            className="block rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3 transition hover:border-[var(--badge-teal-border)]"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-sm text-[var(--ink)] leading-snug">
                {pkg.title}
              </span>
              <span className="shrink-0 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                {pkg.durationDays}D/{pkg.durationNights}N
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--hint)]">
              <span>{pkg.agentName}</span>
              {pkg.verified && (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--badge-teal-border)] bg-[var(--badge-teal-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--badge-teal-ink)]">
                  <ShieldCheck size={11} /> Verified
                </span>
              )}
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-base font-bold text-[var(--badge-emerald-ink)]">
                {formatInrMinor(pkg.priceInrMinor)}{" "}
                <span className="text-xs font-normal text-[var(--hint)]">
                  {scopeText(pkg.priceScope)}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--badge-teal-ink)]">
                View <ArrowUpRight size={12} />
              </span>
            </div>
            {pkg.highlights.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {pkg.highlights.slice(0, 3).map((item) => (
                  <span
                    key={item}
                    className="rounded-md border border-[var(--line)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--ink)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}

function ItineraryActionCardView({ card }: { card: ItineraryActionCard }) {
  const params = new URLSearchParams({
    destination: card.destination,
    people: String(card.people),
  });
  if (card.origin) params.set("origin", card.origin);
  if (card.start) params.set("start", card.start);
  if (card.end) params.set("end", card.end);
  if (card.budgetInr !== undefined) {
    params.set("budgetInr", String(card.budgetInr));
  }
  const href = `/plan?${params.toString()}`;

  return (
    <div className="rich flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[var(--sea,var(--badge-indigo-border))]/45 bg-[var(--mint,var(--surface-2))] p-4 sm:p-5 text-[var(--ink)] shadow-xs">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
          <Compass size={16} className="text-[var(--primary,var(--accent))]" />
          <span>Ready to build your {card.destination} itinerary?</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--hint)]">
          {card.origin && <span>From {card.origin}</span>}
          <span>
            {card.people} {card.people === 1 ? "traveller" : "travellers"}
          </span>
          {card.budgetInr !== undefined && (
            <span>Budget ₹{card.budgetInr.toLocaleString("en-IN")}</span>
          )}
          {card.start && (
            <span className="inline-flex items-center gap-1">
              <Calendar size={12} /> {card.start}
              {card.end ? ` → ${card.end}` : ""}
            </span>
          )}
        </div>
      </div>
      <Link
        href={href}
        className="cta !rounded-2xl !bg-[var(--primary,var(--accent))] !text-[var(--accent-ink)] text-xs"
      >
        Open in Trip Planner <ArrowUpRight size={14} />
      </Link>
    </div>
  );
}

function ChatCardsList({ cards }: { cards?: ChatCard[] }) {
  if (!cards || cards.length === 0) return null;
  return (
    <div className="mt-4 space-y-3">
      {cards.map((card, index) => {
        switch (card.type) {
          case "permit_alert":
            return <PermitAlertCardView key={`permit-${index}`} card={card} />;
          case "flights":
            return <FlightsCardView key={`flights-${index}`} card={card} />;
          case "trains":
            return <TrainsCardView key={`trains-${index}`} card={card} />;
          case "agent_packages":
            return (
              <AgentPackagesCardView key={`packages-${index}`} card={card} />
            );
          case "itinerary_action":
            return (
              <ItineraryActionCardView key={`itinerary-${index}`} card={card} />
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

function SourcesFooter({
  sources,
}: {
  sources?: Message["sources"];
}) {
  const [open, setOpen] = useState(true);
  const stories = sources?.stories ?? [];
  const tools = sources?.tools ?? [];

  if (stories.length === 0 && tools.length === 0) return null;

  return (
    <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/65 px-3.5 py-2.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 bg-transparent border-0 p-0 rounded-none text-xs font-semibold text-[var(--hint)] hover:bg-transparent hover:border-transparent"
      >
        <span className="flex items-center gap-2">
          <span>
            Sources {stories.length > 0 ? `(${stories.length})` : ""}
          </span>
          {tools.length > 0 && (
            <span className="font-normal text-[11px] text-[var(--hint)]">
              · {tools.join(" · ")}
            </span>
          )}
        </span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && stories.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {stories.map((s, i) => {
            const externalHref = s.url ? safeExternalUrl(s.url) : null;
            const badgeText =
              s.sourceType === "official" ? "Official" : "Community";
            const chipClass =
              "inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1 text-xs text-[var(--ink)] hover:border-[var(--line-strong)] hover:text-[var(--accent-hover)] transition-colors";
            const label = `[${i + 1}] ${s.title}`;

            return externalHref ? (
              <a
                key={s.id}
                id={`source-${i + 1}`}
                href={externalHref}
                target="_blank"
                rel="noopener noreferrer"
                className={chipClass}
              >
                <span className="font-medium truncate max-w-[260px] sm:max-w-[340px]">
                  {label}
                </span>
                <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--hint)]">
                  {badgeText}
                </span>
                <ArrowUpRight size={12} className="shrink-0 text-[var(--hint)]" />
              </a>
            ) : (
              <Link
                key={s.id}
                id={`source-${i + 1}`}
                href={"/posts/" + s.id}
                className={chipClass}
              >
                <span className="font-medium truncate max-w-[260px] sm:max-w-[340px]">
                  {label}
                </span>
                <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--hint)]">
                  {badgeText}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Assistant({
  hosted,
  initialQuery = "",
}: {
  hosted: boolean;
  initialQuery?: string;
}) {
  const [rooms, setRooms] = useState<ConversationSummary[]>([]);
  const [room, setRoom] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState(initialQuery);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, number>>({});

  const abort = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  function refreshRooms() {
    api("conversations")
      .then((list) => setRooms(Array.isArray(list) ? list : []))
      .catch((e) => setError((e as Error).message));
  }

  useEffect(() => {
    refreshRooms();
  }, []);

  useEffect(() => {
    if (initialQuery) {
      textareaRef.current?.focus();
    }
  }, [initialQuery]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    if (messages.length > 0 || busy) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, busy]);

  function startNewChat() {
    if (busy) return;
    setRoom("");
    setMessages([]);
    setError("");
    setSidebarOpen(false);
    textareaRef.current?.focus();
  }

  async function selectConversation(id: string) {
    if (busy) return;
    setSidebarOpen(false);
    setError("");
    if (!id) {
      startNewChat();
      return;
    }
    try {
      setRoom(id);
      const loaded = (await api("conversations/" + id)) as Message[];
      setMessages(Array.isArray(loaded) ? loaded : []);
      const restoredFeedback: Record<string, number> = {};
      for (const msg of loaded ?? []) {
        if (msg.feedback === 1 || msg.feedback === -1) {
          restoredFeedback[msg.id] = msg.feedback;
        }
      }
      setFeedbackMap(restoredFeedback);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function renameConversation(targetId: string, currentTitle: string) {
    const title = prompt("Conversation title", currentTitle);
    if (!title?.trim()) return;
    try {
      await api("conversations/" + targetId, "PATCH", { title: title.trim() });
      refreshRooms();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function deleteConversation(targetId: string) {
    if (!confirm("Delete conversation?")) return;
    try {
      await api("conversations/" + targetId, "DELETE");
      if (room === targetId) {
        setRoom("");
        setMessages([]);
      }
      refreshRooms();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function send(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || busy) return;

    setBusy(true);
    setError("");
    setInput("");

    const controller = new AbortController();
    abort.current = controller;
    const optimisticId = `stream-${crypto.randomUUID()}`;

    try {
      const id =
        room ||
        (await api("conversations", "POST", { title: question.slice(0, 80) }))
          .id;
      setRoom(id);
      refreshRooms();

      setMessages((rows) => [
        ...rows,
        { id: crypto.randomUUID(), role: "user", body: question },
      ]);

      const res = await fetch(
        "/api/v1/conversations/" + id + "/messages?stream=1",
        {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: question }),
        },
      );

      if (!res.ok) {
        const errResult = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw Error(errResult?.error || "Unable to get a response");
      }

      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        const result = (await res.json()) as Message;
        setMessages((rows) => [...rows, result]);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) throw Error("Streaming unavailable");

      const decoder = new TextDecoder();
      let buffer = "";

      const applyStreamLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        const event = JSON.parse(trimmed) as {
          type: string;
          cards?: ChatCard[];
          references?: MessageSource[];
          tools?: string[];
          text?: string;
          message?: Message;
          error?: string;
        };

        if (event.type === "error") {
          throw Error(event.error || "Unable to get a response");
        }

        if (event.type === "meta") {
          const nextMeta = {
            cards: event.cards ?? [],
            sources: {
              tools: event.tools ?? [],
              stories: event.references ?? [],
            },
          };
          setMessages((rows) => {
            const exists = rows.some((r) => r.id === optimisticId);
            if (!exists) {
              return [
                ...rows,
                { id: optimisticId, role: "assistant", body: "", ...nextMeta },
              ];
            }
            return rows.map((r) =>
              r.id === optimisticId ? { ...r, ...nextMeta } : r,
            );
          });
          return;
        }

        if (event.type === "delta" && typeof event.text === "string") {
          const chunk = event.text;
          setMessages((rows) => {
            const exists = rows.some((r) => r.id === optimisticId);
            if (!exists) {
              return [
                ...rows,
                { id: optimisticId, role: "assistant", body: chunk },
              ];
            }
            return rows.map((r) =>
              r.id === optimisticId ? { ...r, body: r.body + chunk } : r,
            );
          });
          return;
        }

        if (event.type === "done") {
          const saved = event.message;
          setMessages((rows) => {
            const existing = rows.find((r) => r.id === optimisticId);
            const finalMsg: Message = {
              id: saved?.id ?? optimisticId,
              role: "assistant",
              body: saved?.body ?? existing?.body ?? "",
              cards: event.cards ?? saved?.cards ?? existing?.cards,
              sources: saved?.sources ?? existing?.sources ?? {
                tools: event.tools ?? [],
                stories: event.references ?? [],
              },
              feedback: saved?.feedback ?? null,
            };
            if (!existing) return [...rows, finalMsg];
            return rows.map((r) => (r.id === optimisticId ? finalMsg : r));
          });
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          applyStreamLine(line);
        }
      }

      buffer += decoder.decode();
      if (buffer.trim()) {
        applyStreamLine(buffer);
      }
    } catch (e) {
      setMessages((rows) =>
        rows.filter(
          (r) =>
            r.id !== optimisticId ||
            r.body.trim().length > 0 ||
            (r.cards?.length ?? 0) > 0,
        ),
      );
      setError(controller.signal.aborted ? "Stopped" : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitFeedback(messageId: string, value: 1 | -1) {
    if (!room) return;
    const prev = feedbackMap[messageId];
    setFeedbackMap((m) => ({ ...m, [messageId]: value }));
    try {
      await api("conversations/" + room + "/feedback", "PUT", {
        id: messageId,
        value,
      });
    } catch (e) {
      setFeedbackMap((m) => {
        const next = { ...m };
        if (prev === undefined) delete next[messageId];
        else next[messageId] = prev;
        return next;
      });
      setError((e as Error).message);
    }
  }

  async function copyMessage(messageId: string, body: string) {
    try {
      await navigator.clipboard.writeText(body);
      setCopiedId(messageId);
      setTimeout(() => {
        setCopiedId((cur) => (cur === messageId ? null : cur));
      }, 2000);
    } catch {
      setError("Could not copy to clipboard");
    }
  }

  function handleComposerKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  }

  const lastUserQuestion =
    [...messages].reverse().find((m) => m.role === "user")?.body ?? "";

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="p-3 border-b border-[var(--line)]">
        <button
          type="button"
          onClick={startNewChat}
          disabled={busy}
          className="cta w-full justify-center !rounded-2xl !bg-[var(--primary,var(--accent))] !text-[var(--accent-ink)] text-xs"
        >
          <Plus size={15} />
          <span>New Trip Chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--hint)]">
          Recent Chats
        </div>
        {rooms.length === 0 ? (
          <p className="px-2 py-3 text-xs text-[var(--hint)] leading-relaxed m-0">
            No saved trips yet. Ask a question to start a thread.
          </p>
        ) : (
          rooms.map((r) => {
            const active = r.id === room;
            return (
              <div
                key={r.id}
                className={`group flex items-center gap-1 rounded-xl border px-2 py-1.5 transition-colors ${
                  active
                    ? "bg-[var(--mint,var(--tint))] border-[var(--sea,var(--line-strong))]/45"
                    : "bg-transparent border-transparent hover:bg-[var(--surface-2)]"
                }`}
              >
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void selectConversation(r.id)}
                  className={`flex-1 min-w-0 flex items-center gap-2 !bg-transparent !border-0 !p-0 !rounded-none text-left !justify-start text-[13px] hover:!bg-transparent hover:!border-transparent ${
                    active
                      ? "!font-semibold !text-[var(--ink)]"
                      : "!font-medium !text-[var(--ink)]"
                  }`}
                  title={r.title}
                >
                  <MessageSquare
                    size={14}
                    className="shrink-0 text-[var(--hint)]"
                  />
                  <span className="truncate">{r.title}</span>
                </button>
                <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    type="button"
                    aria-label={`Rename ${r.title}`}
                    disabled={busy}
                    onClick={() => void renameConversation(r.id, r.title)}
                    className="icon-btn h-6 w-6 rounded-md bg-transparent border-0 p-0 text-[var(--hint)] hover:bg-[var(--surface-3)] hover:text-[var(--ink)]"
                  >
                    <Pencil size={12} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${r.title}`}
                    disabled={busy}
                    onClick={() => void deleteConversation(r.id)}
                    className="icon-btn h-6 w-6 rounded-md bg-transparent border-0 p-0 text-[var(--hint)] hover:bg-[var(--surface-3)] hover:text-[var(--danger-text)]"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-[var(--line)] px-3 py-2.5 text-[11.5px] text-[var(--hint)]">
        {hosted
          ? "Hosted AI · Grounded Trip Tools"
          : "Local AI · Grounded Trip Tools"}
      </div>
    </div>
  );

  return (
    <div className="relative flex h-[calc(100svh-144px)] md:h-[calc(100svh-92px)] min-h-[520px] w-full overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] shadow-[0_8px_32px_rgba(18,63,54,0.08)]">
      {/* Desktop Left Thread Sidebar */}
      <aside
        aria-label="Trip chat threads"
        className="hidden lg:flex w-[240px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--glass-base,var(--cloud))] backdrop-blur-xl"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Collapsible Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close chat history"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/35 border-0 rounded-none p-0"
          />
          <aside
            aria-label="Trip chat threads"
            className="relative z-10 flex w-[272px] max-w-[85vw] flex-col border-r border-[var(--line)] bg-[var(--paper)] shadow-xl"
          >
            <div className="flex items-center justify-between px-3 py-2.5 border-b border-[var(--line)]">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--hint)]">
                Trip Chats
              </span>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="icon-btn h-7 w-7 rounded-lg bg-transparent border-0 p-0 text-[var(--hint)] hover:bg-[var(--surface-2)]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 min-h-0">{sidebarContent}</div>
          </aside>
        </div>
      )}

      {/* Main Chat Canvas */}
      <section className="flex-1 min-w-0 flex flex-col bg-[var(--cloud)]/35">
        {/* Compact Workspace Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--glass-base,var(--paper))] backdrop-blur-xl px-4 sm:px-6 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Toggle chat history"
              onClick={() => setSidebarOpen((v) => !v)}
              className="lg:hidden icon-btn h-8 w-8 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] text-[var(--ink)] p-0"
            >
              <Menu size={16} />
            </button>
            <h1 className="m-0 font-sans text-[16px] sm:text-[18px] font-bold tracking-tight text-[var(--ink)] truncate">
              Ask Trip Tales
            </h1>
            <span className="pill hidden sm:inline-flex rounded-full bg-[var(--mint,var(--surface-2))] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
              English &amp; Hinglish
            </span>
          </div>

          <div className="flex items-center gap-2">
            {room && (
              <button
                type="button"
                disabled={busy}
                onClick={startNewChat}
                className="lg:hidden inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)]"
              >
                <Plus size={13} />
                <span>New</span>
              </button>
            )}
            <Link
              href="/plan"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:border-[var(--primary,var(--line-strong))] hover:text-[var(--primary,var(--accent-hover))]"
            >
              <Compass size={13} />
              <span>Trip Planner</span>
            </Link>
          </div>
        </div>

        {/* Scrollable Message Stream or Empty Welcome State */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          {messages.length === 0 && !busy ? (
            <div className="mx-auto flex min-h-full max-w-[780px] flex-col items-center justify-center py-4">
              <TripTalesMark className="h-14 w-14 mb-4" />
              <h2 className="m-0 text-center font-serif text-[26px] sm:text-[32px] font-normal tracking-tight text-[var(--ink)]">
                Where are we planning next?
              </h2>
              <p className="mt-2 mb-0 max-w-[540px] text-center text-sm text-[var(--hint)] leading-relaxed">
                Plan Indian trips in English or Hinglish with grounded ILP/PAP
                permits, rail &amp; flight hubs, and verified partner packages.
              </p>

              <div className="mt-7 grid w-full max-w-[700px] grid-cols-1 gap-3 sm:grid-cols-2">
                {STARTER_PROMPTS.map(({ tag, prompt, icon: Icon }) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={busy}
                    onClick={() => void send(prompt)}
                    className="group flex flex-col !items-start !justify-between gap-2.5 !rounded-[20px] !border-[var(--sea,var(--line))]/40 !bg-[var(--mint,var(--surface-2))] !p-4 text-left transition hover:!border-[var(--primary,var(--accent))] hover:shadow-sm"
                  >
                    <span className="pill inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--paper)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary,var(--accent-hover))]">
                      <Icon size={12} />
                      <span>{tag}</span>
                    </span>
                    <span className="text-[13.5px] font-semibold leading-snug text-[var(--ink)] group-hover:text-[var(--primary,var(--accent-hover))]">
                      {prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[780px] space-y-6">
              {messages.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-[20px] rounded-br-[4px] bg-[var(--primary,var(--accent))] px-4 py-3 text-[14.5px] leading-relaxed text-[var(--accent-ink)] shadow-xs whitespace-pre-wrap break-words">
                      {m.body}
                    </div>
                  </div>
                ) : (
                  <div
                    key={m.id}
                    role="article"
                    className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] px-5 py-5 shadow-[0_4px_20px_rgba(18,63,54,0.05)] sm:px-6"
                  >
                    <div className="mb-3 flex items-center gap-2">
                      <TripTalesMark className="h-5 w-5 shrink-0" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--hint)]">
                        Trip Tales
                      </span>
                    </div>

                    {m.body ? (
                      <MarkdownContent
                        content={m.body}
                        references={m.sources?.stories}
                      />
                    ) : (
                      busy && (
                        <div className="space-y-2 py-1">
                          <div className="h-3 w-3/4 rounded-full bg-[var(--surface-2)] animate-pulse" />
                          <div className="h-3 w-1/2 rounded-full bg-[var(--surface-2)] animate-pulse" />
                        </div>
                      )
                    )}

                    <ChatCardsList cards={m.cards} />

                    <SourcesFooter sources={m.sources} />

                    {!m.id.startsWith("stream-") && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void copyMessage(m.id, m.body)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--hint)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
                          >
                            {copiedId === m.id ? (
                              <>
                                <Check size={13} />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={13} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label="Helpful"
                            aria-pressed={feedbackMap[m.id] === 1}
                            onClick={() => void submitFeedback(m.id, 1)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                              feedbackMap[m.id] === 1
                                ? "border-[var(--accent)] bg-[var(--tint)] text-[var(--accent-hover)]"
                                : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--hint)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
                            }`}
                          >
                            <ThumbsUp size={13} />
                          </button>
                          <button
                            type="button"
                            aria-label="Unhelpful"
                            aria-pressed={feedbackMap[m.id] === -1}
                            onClick={() => void submitFeedback(m.id, -1)}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                              feedbackMap[m.id] === -1
                                ? "border-[var(--danger-text)] bg-[var(--reddit-tint)] text-[var(--danger-text)]"
                                : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--hint)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
                            }`}
                          >
                            <ThumbsDown size={13} />
                          </button>
                        </div>

                        <Link
                          href="/plan"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-hover)] hover:underline"
                        >
                          <Compass size={13} />
                          <span>Build a full plan</span>
                        </Link>
                      </div>
                    )}
                  </div>
                ),
              )}

              {busy && !messages.some((m) => m.id.startsWith("stream-")) && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rich rounded-[24px] border border-[var(--line)] bg-[var(--glass-raised,var(--paper))] px-5 py-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <TripTalesMark className="h-5 w-5 animate-pulse shrink-0" />
                      <span className="text-sm font-semibold text-[var(--ink)]">
                        Checking routes, permits, stays &amp; packages...
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => abort.current?.abort()}
                      className="btn-secondary text-xs py-1 px-3"
                    >
                      <Square size={11} />
                      <span>Stop</span>
                    </button>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="h-3 w-3/4 rounded-full bg-[var(--surface-2)] animate-pulse" />
                    <div className="h-3 w-1/2 rounded-full bg-[var(--surface-2)] animate-pulse" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="shrink-0 px-4 sm:px-6 pb-2">
            <div
              role="status"
              className="mx-auto flex max-w-[780px] items-center justify-between gap-2 rounded-xl border border-[var(--alert-amber-border)] bg-[var(--alert-amber-bg)] px-3.5 py-2 text-xs font-medium text-[var(--alert-amber-ink)]"
            >
              <span className="flex items-center gap-2">
                <AlertCircle size={14} />
                <span>{error}</span>
              </span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setError("")}
                className="icon-btn h-5 w-5 rounded bg-transparent border-0 p-0 text-[var(--alert-amber-ink)]"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        )}

        {/* Sticky Bottom Composer */}
        <div className="shrink-0 border-t border-[var(--line)] bg-[var(--glass-base,var(--paper))] backdrop-blur-xl px-4 sm:px-6 py-3">
          <form
            className="mx-auto max-w-[780px]"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <div className="composer !m-0 flex !flex-col !items-stretch !gap-2 !rounded-[20px] border border-[var(--line-strong)] !bg-[var(--glass-raised,var(--surface-2))] px-4 pt-3 pb-2.5 backdrop-blur-xl transition-colors focus-within:border-[var(--primary,var(--accent))] focus-within:!bg-[var(--paper)] shadow-[0_8px_24px_rgba(18,63,54,0.06)]">
              <textarea
                ref={textareaRef}
                name="message"
                rows={1}
                required
                disabled={busy}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="Delhi se Sikkim jana hai 4 din ke liye 20k budget..."
                maxLength={2000}
                className="w-full min-h-[44px] max-h-[160px] resize-none border-0 bg-transparent p-0 m-0 rounded-none text-[14.5px] leading-relaxed text-[var(--ink)] placeholder:text-[var(--hint)] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--line)]/60">
                <span className="hidden sm:inline text-[11.5px] text-[var(--hint)]">
                  Enter to send · Shift+Enter for new line
                </span>
                <div className="ml-auto flex items-center gap-2">
                  {!busy && lastUserQuestion && (
                    <button
                      type="button"
                      onClick={() => void send(lastUserQuestion)}
                      className="inline-flex !h-auto !w-auto items-center gap-1 !rounded-full border border-[var(--line)] !bg-[var(--paper)] !px-3 !py-1.5 text-xs font-semibold !text-[var(--ink)] hover:border-[var(--line-strong)]"
                    >
                      <RotateCcw size={12} />
                      <span>Regenerate</span>
                    </button>
                  )}
                  {busy ? (
                    <button
                      type="button"
                      onClick={() => abort.current?.abort()}
                      className="btn-secondary !h-auto !w-auto text-xs"
                    >
                      <Square size={12} />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      className="cta !h-auto !w-auto !rounded-[14px] !bg-[var(--primary,var(--accent))] !px-4 !py-2 !text-[var(--accent-ink)] text-xs"
                    >
                      <ArrowUp size={14} />
                      <span>Send</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
