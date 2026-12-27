"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Compass,
  PackageCheck,
  Plane,
  ShieldCheck,
  TrainFront,
} from "lucide-react";
import { api, Action } from "../community/controls";
import type {
  AgentPackagesCard,
  ChatCard,
  FlightsCard,
  ItineraryActionCard,
  PermitAlertCard,
  TrainsCard,
} from "./cards";

type Message = {
  role: string;
  body: string;
  id: string;
  cards?: ChatCard[];
  sources?: {
    tools: string[];
    stories: {
      title: string;
      id: string;
      url?: string;
      sourceType?: "official" | "traveller_report";
    }[];
  };
};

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
    <div className="rounded-2xl border border-[var(--alert-amber-border)] bg-[var(--alert-amber-bg)] p-4 text-[var(--alert-amber-body)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--alert-amber-ink)] font-semibold text-sm">
          <AlertTriangle size={16} />
          <span>Permit &amp; Season Alert · {card.destination}</span>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-[var(--paper)] px-2.5 py-1 text-[var(--alert-amber-ink)] border border-[var(--alert-amber-border)] font-medium">
            Best: {card.bestMonths}
          </span>
          <span className="rounded-full bg-[var(--paper)] px-2.5 py-1 text-[var(--ink)] border border-[var(--line)] font-medium">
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
    <div className="rounded-2xl border border-[var(--badge-sky-border)] bg-[var(--surface-2)] p-4 text-[var(--ink)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--badge-sky-ink)] font-semibold text-sm">
          <Plane size={16} />
          <span>
            Flights · {card.origin} → {card.destination}
          </span>
        </div>
        {(card.originCode || card.destCode) && (
          <span className="rounded-full bg-[var(--badge-sky-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--badge-sky-ink)] border border-[var(--badge-sky-border)]">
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
    <div className="rounded-2xl border border-[var(--badge-emerald-border)] bg-[var(--surface-2)] p-4 text-[var(--ink)] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[var(--badge-emerald-ink)] font-semibold text-sm">
          <TrainFront size={16} />
          <span>
            Trains · {card.origin} → {card.destination}
          </span>
        </div>
        {(card.originCode || card.destCode) && (
          <span className="rounded-full bg-[var(--badge-emerald-bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--badge-emerald-ink)] border border-[var(--badge-emerald-border)]">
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
    <div className="rounded-2xl border border-[var(--badge-teal-border)] bg-[var(--surface-2)] p-4 text-[var(--ink)] shadow-sm">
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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--badge-indigo-border)] bg-[var(--surface-2)] p-4 text-[var(--ink)] shadow-sm">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--badge-indigo-ink)]">
          <Compass size={16} />
          <span>
            Ready to build your {card.destination} itinerary?
          </span>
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
      <Link href={href} className="cta text-xs">
        Open in Trip Planner <ArrowUpRight size={14} />
      </Link>
    </div>
  );
}

function ChatCardsList({ cards }: { cards?: ChatCard[] }) {
  if (!cards || cards.length === 0) return null;
  return (
    <div className="mt-3 space-y-3">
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

export function Assistant({ hosted }: { hosted: boolean }) {
  const [rooms, setRooms] = useState<{ id: string; title: string }[]>([]),
    [room, setRoom] = useState(""),
    [messages, setMessages] = useState<Message[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);

  function update() {
    api("conversations")
      .then(setRooms)
      .catch((e) => setError(e.message));
  }

  useEffect(() => {
    update();
  }, []);

  async function send(question: string) {
    if (!question.trim() || busy) return;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    abort.current = controller;
    try {
      const id =
        room ||
        (await api("conversations", "POST", { title: question.slice(0, 80) }))
          .id;
      setRoom(id);
      update();
      setMessages((rows) => [
        ...rows,
        { id: crypto.randomUUID(), role: "user", body: question },
      ]);
      const res = await fetch("/api/v1/conversations/" + id + "/messages", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question }),
      });
      const result = await res.json();
      if (!res.ok) throw Error(result.error);
      setMessages((rows) => [...rows, result]);
    } catch (e) {
      setError(controller.signal.aborted ? "Stopped" : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-w-0 max-w-full">
      <h1>Ask Trip Tales</h1>
      <p>
        Plan Indian trips in English or Hinglish with grounded permits, transit
        hubs, and partner packages.{" "}
        {hosted
          ? "Hosted AI is enabled for this instance."
          : "This instance uses local AI with grounded trip tools."}
      </p>
      <fieldset disabled={busy}>
        <select
          aria-label="Chat history"
          value={room}
          onChange={async (e) => {
            const id = e.target.value;
            setRoom(id);
            setMessages(id ? await api("conversations/" + id) : []);
          }}
        >
          <option value="">New chat</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
        {room && (
          <div className="actions">
            <button
              onClick={async () => {
                const title = prompt("Conversation title");
                if (title) {
                  await api("conversations/" + room, "PATCH", { title });
                  update();
                }
              }}
            >
              Rename
            </button>
            <button
              onClick={async () => {
                if (confirm("Delete conversation?")) {
                  await api("conversations/" + room, "DELETE");
                  setRoom("");
                  setMessages([]);
                  update();
                }
              }}
            >
              Delete
            </button>
          </div>
        )}
      </fieldset>
      {messages.map((m) => (
        <div key={m.id} className="box">
          <strong>{m.role === "user" ? "You" : "Trip Tales"}</strong>
          <p className="whitespace-pre-wrap chat-message-body">{m.body}</p>
          {m.role === "assistant" && <ChatCardsList cards={m.cards} />}
          {m.sources?.stories && m.sources.stories.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {m.sources.stories.map((s, i) => {
                const externalHref = s.url ? safeExternalUrl(s.url) : null;
                return externalHref ? (
                  <a
                    key={s.id}
                    href={externalHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    [{i + 1}] {s.title}
                  </a>
                ) : (
                  <Link
                    key={s.id}
                    href={"/posts/" + s.id}
                    className="underline"
                  >
                    [{i + 1}] {s.title}
                  </Link>
                );
              })}
            </div>
          )}
          {m.role === "assistant" && (
            <>
              {m.sources?.tools && m.sources.tools.length > 0 && (
                <small className="mt-2 block">
                  {m.sources.tools.join(" · ")}
                </small>
              )}
              <div className="actions">
                <button onClick={() => navigator.clipboard.writeText(m.body)}>
                  Copy
                </button>
                {[1, -1].map((value) => (
                  <Action
                    key={value}
                    path={"conversations/" + room + "/feedback"}
                    body={{ id: m.id, value }}
                    after={() => setError("Feedback saved")}
                  >
                    {value === 1 ? "Helpful" : "Unhelpful"}
                  </Action>
                ))}
                <Link href="/plan">Build a plan</Link>
              </div>
            </>
          )}
        </div>
      ))}
      {error && <p role="status">{error}</p>}
      {busy ? (
        <button
          type="button"
          className="btn-secondary"
          onClick={() => abort.current?.abort()}
        >
          Checking sources… Stop
        </button>
      ) : (
        <form
          className="settings"
          onSubmit={(e) => {
            e.preventDefault();
            void send(String(new FormData(e.currentTarget).get("message")));
            e.currentTarget.reset();
          }}
        >
          <textarea
            name="message"
            required
            placeholder="Delhi se Sikkim jana hai 4 din ke liye 20k budget..."
            maxLength={2000}
          />
          <div className="actions">
            <button className="cta">Send</button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  send(
                    [...messages].reverse().find((m) => m.role === "user")
                      ?.body || "",
                  )
                }
              >
                Regenerate
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
