"use client";
import { useState, useRef, useEffect } from "react";
import { api, Action } from "../community/controls";
import Link from "next/link";
type Message = {
  role: string;
  body: string;
  id: string;
  sources?: {
    tools: string[];
    stories: { title: string; id: string; url?: string }[];
  };
};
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
    <div>
      <h1>Ask Trip Tales</h1>
      <p>
        Search experiences and plan your trip.{" "}
        {hosted
          ? "Hosted AI fallback is enabled for this instance."
          : "This instance uses local AI."}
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
          <p className="whitespace-pre-wrap">{m.body}</p>
          {m.sources?.stories?.map((s, i) =>
            s.url?.startsWith("https://") ? (
              <a
                key={s.id}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                [{i + 1}] {s.title}{" "}
              </a>
            ) : (
              <Link key={s.id} href={"/posts/" + s.id}>
                [{i + 1}] {s.title}{" "}
              </Link>
            ),
          )}
          {m.role === "assistant" && (
            <>
              <small>{m.sources?.tools?.join(" · ")}</small>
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
        <button onClick={() => abort.current?.abort()}>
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
            placeholder="Delhi se 5 din ki budget trip?"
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
