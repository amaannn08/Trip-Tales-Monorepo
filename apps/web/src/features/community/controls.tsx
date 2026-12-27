"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  ArrowBigUp,
  ArrowBigDown,
  MessageCircle,
  Bookmark,
  Share2,
  Flag,
  EyeOff,
} from "lucide-react";
import type { Story } from "../posts/schema";
export async function api(path: string, method = "GET", body: unknown = {}) {
  const res = await fetch("/api/v1/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) {
    location.replace("/login");
    throw Error("Sign in to continue");
  }
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Try again");
  return result;
}
export function Action({
  path,
  method = "PUT",
  body,
  children,
  after,
  className,
}: {
  path: string;
  method?: string;
  body?: unknown;
  children: ReactNode;
  after?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      type="button"
      className={className}
      onClick={async () => {
        setBusy(true);
        try {
          await api(path, method, body);
          if (after) after();
          else router.refresh();
        } catch (e) {
          alert((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
    </button>
  );
}
export function Vote({
  path,
  value,
  score,
}: {
  path: string;
  value: number;
  score: number;
}) {
  const [mine, setMine] = useState(value),
    [sending, setSending] = useState(false);
  async function vote(direction: number) {
    const next = direction === mine ? 0 : direction;
    setSending(true);
    setMine(next);
    try {
      await api(path + "/vote", "PUT", { value: next });
    } catch (e) {
      setMine(mine);
      alert((e as Error).message);
    } finally {
      setSending(false);
    }
  }
  return (
    <span className="vote">
      <button
        aria-label="Upvote"
        aria-pressed={mine === 1}
        disabled={sending}
        onClick={() => vote(1)}
      >
        <ArrowBigUp />
      </button>
      {score + mine - value}
      <button
        aria-label="Downvote"
        aria-pressed={mine === -1}
        disabled={sending}
        onClick={() => vote(-1)}
      >
        <ArrowBigDown />
      </button>
    </span>
  );
}
export type Stats = {
  score: number;
  vote: number;
  collection?: string;
  comments: number;
  choices: number[];
};
export function useStats(ids: string[]) {
  const key = ids.join("&id=");
  const [stats, setStats] = useState<Record<string, Stats>>({});
  const reload = useCallback(() => {
    if (key)
      api("activity?id=" + key)
        .then(setStats)
        .catch(() => {});
  }, [key]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { stats, reload };
}
async function report(path: string) {
  const reason = prompt("Why are you reporting this?");
  if (reason)
    try {
      await api(path + "/report", "POST", { reason });
      alert("Report submitted");
    } catch (e) {
      alert((e as Error).message);
    }
}
export function Interactions({
  post,
  stats,
  reload,
}: {
  post: Story;
  stats?: Stats;
  reload: () => void;
}) {
  const path = "posts/" + post.id;
  const [hidden, setHidden] = useState(false);
  const router = useRouter();
  async function save() {
    const collection =
      stats?.collection || prompt("Save to collection", "Saved");
    if (!collection) return;
    try {
      await api(path + "/save", stats?.collection ? "DELETE" : "PUT", {
        collection,
      });
      reload();
      router.refresh();
    } catch (e) {
      alert((e as Error).message);
    }
  }
  if (hidden) return <p>Hidden from your feed.</p>;
  return (
    <>
      {post.post_type === "Poll" &&
        post.extras.options?.map((label, i) => (
          <div className="poll" key={i}>
            <Action path={path + "/poll"} body={{ choice: i }} after={reload}>
              {label} · {stats?.choices.filter((n) => n === i).length || 0}{" "}
              votes
            </Action>
          </div>
        ))}
      <div className="interactions">
        {stats && (
          <Vote
            key={stats.vote}
            path={path}
            value={stats.vote}
            score={stats.score}
          />
        )}
        <Link aria-label="Discussion" href={"/" + path + "#discussion"}>
          <MessageCircle />
          {stats?.comments || 0}
        </Link>
        <button onClick={save} title={stats?.collection}>
          <Bookmark fill={stats?.collection ? "currentColor" : "none"} />
          {stats?.collection ? "Saved" : "Save"}
        </button>
        <button
          onClick={async () => {
            const url = location.origin + "/" + path;
            try {
              if (navigator.share) await navigator.share({ url });
              else {
                await navigator.clipboard.writeText(url);
                alert("Link copied");
              }
            } catch {
              prompt("Share this link", url);
            }
          }}
        >
          <Share2 />
          Share
        </button>
        <button aria-label="Report post" onClick={() => report(path)}>
          <Flag />
        </button>
        <Action
          path="me/relationships"
          body={{ kind: "hide", target: post.id }}
          after={() => {
            setHidden(true);
            router.refresh();
          }}
        >
          <EyeOff aria-label="Hide post" />
        </Action>
      </div>
    </>
  );
}
type Comment = {
  id: string;
  body: string;
  author_id: string;
  profiles: { display_name: string; username?: string };
  created_at: string;
  depth: number;
  deleted: boolean;
  parent_id: string | null;
  score: number;
  vote: number;
};
export function Discussion({
  post,
  uid,
  mod,
}: {
  post: Story;
  uid?: string;
  mod: boolean;
}) {
  const { stats, reload } = useStats([post.id]);
  const [comments, setComments] = useState<Comment[]>([]),
    [sort, setSort] = useState("Best"),
    [reply, setReply] = useState<string | null>(null),
    [error, setError] = useState("");
  const path = "posts/" + post.id;
  const load = useCallback(
    () =>
      api(path + "/comments")
        .then(setComments)
        .catch((e) => setError(e.message)),
    [path],
  );
  useEffect(() => {
    void load();
  }, [load]);
  function composer(parent: string | null) {
    if (!uid) return <Link href="/login">Sign in to comment</Link>;
    if (post.locked) return <p>Discussion locked</p>;
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          try {
            await api(path + "/comments", "POST", {
              parent_id: parent,
              body: new FormData(form).get("body"),
            });
            form.reset();
            setReply(null);
            setError("");
            await load();
            reload();
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <textarea
          name="body"
          maxLength={4000}
          required
          placeholder="Add a comment"
        />
        <button className="cta">Comment</button>
      </form>
    );
  }
  function thread(parent: string | null): ReactNode {
    return comments
      .filter((c) => c.parent_id === parent)
      .sort((a, b) =>
        sort === "Best"
          ? b.score - a.score
          : sort === "Latest"
            ? b.created_at.localeCompare(a.created_at)
            : 0,
      )
      .map((c) => {
        const url = "comments/" + c.id;
        return (
          <details
            key={c.id}
            id={c.id}
            open
            className={c.depth < 5 ? "thread" : "deep"}
          >
            <summary>
              {c.profiles.username
                ? "@" + c.profiles.username
                : c.profiles.display_name}{" "}
              · {new Date(c.created_at).toLocaleDateString()}
            </summary>
            <p>{c.deleted ? "[removed]" : c.body}</p>
            {!c.deleted && (
              <div className="interactions">
                <Vote path={url} value={c.vote} score={c.score} />
                <button onClick={() => setReply(reply === c.id ? null : c.id)}>
                  Reply
                </button>
                <button onClick={() => report(url)}>Report</button>
                {uid === c.author_id && (
                  <>
                    <button
                      onClick={async () => {
                        const body = prompt("Edit comment", c.body);
                        if (body)
                          try {
                            await api(url, "PATCH", { body });
                            await load();
                          } catch (e) {
                            setError((e as Error).message);
                          }
                      }}
                    >
                      Edit
                    </button>
                    <Action path={url} method="DELETE" after={load}>
                      Delete
                    </Action>
                  </>
                )}
                {mod && (
                  <Action
                    path={url + "/moderate"}
                    body={{ decision: "remove" }}
                    after={load}
                  >
                    Remove
                  </Action>
                )}
              </div>
            )}
            {reply === c.id && composer(c.id)}
            {thread(c.id)}
          </details>
        );
      });
  }
  return (
    <div id="discussion">
      <Interactions post={post} stats={stats[post.id]} reload={reload} />
      {mod && (
        <div className="actions">
          {[
            post.locked ? "unlock" : "lock",
            post.pinned ? "unpin" : "pin",
            "remove",
          ].map((decision) => (
            <Action
              key={decision}
              path={path + "/moderate"}
              body={{ decision }}
            >
              {decision}
            </Action>
          ))}
        </div>
      )}
      <h2>Discussion</h2>
      {composer(null)}
      {error && <p role="alert">{error}</p>}
      <select
        aria-label="Comment order"
        onChange={(e) => setSort(e.target.value)}
      >
        {["Best", "Latest", "Oldest"].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      {thread(null)}
    </div>
  );
}
