"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowBigUp,
  ArrowBigDown,
  MessageCircle,
  Bookmark,
  Share2,
  Flag,
  EyeOff,
  Check,
  X,
} from "lucide-react";
import type { Story } from "../posts/schema";

const QUICK_COLLECTIONS = [
  "Saved",
  "Bucket List",
  "Weekend Trips",
  "India 2026",
] as const;

const REPORT_REASONS = [
  "Spam or promotional",
  "Misleading travel info",
  "Inappropriate content",
  "Duplicate report",
] as const;

export class ApiClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
  }
}

export async function api(
  path: string,
  method = "GET",
  body: unknown = {},
  options?: { redirectOn401?: boolean },
) {
  const res = await fetch("/api/v1/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  if (res.status === 401) {
    if (options?.redirectOn401 !== false) {
      location.replace("/login");
    }
    throw new ApiClientError("Sign in to continue", 401);
  }
  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiClientError(result.error || "Try again", res.status);
  }
  return result;
}

function isAuthError(err: unknown): boolean {
  return err instanceof ApiClientError && err.status === 401;
}

function InlineNotice({
  message,
  needAuth,
  onDismiss,
}: {
  message: string;
  needAuth?: boolean;
  onDismiss?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="tt-inline-notice" role="alert">
      <span>
        {message}{" "}
        {needAuth && (
          <Link href="/login" className="tt-inline-signin">
            Sign in
          </Link>
        )}
      </span>
      {onDismiss && (
        <button
          type="button"
          className="tt-inline-dismiss"
          aria-label="Dismiss message"
          onClick={onDismiss}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="tt-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="tt-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="tt-modal-head">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="tt-modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function SaveCollectionModal({
  path,
  currentCollection,
  onClose,
  onSaved,
}: {
  path: string;
  currentCollection?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(currentCollection || "Saved");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; needAuth: boolean } | null>(
    null,
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function submitSave(e: React.FormEvent) {
    e.preventDefault();
    const collection = name.trim();
    if (!collection) {
      setError({ message: "Enter a collection name.", needAuth: false });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api(
        path + "/save",
        "PUT",
        { collection },
        { redirectOn401: false },
      );
      onSaved();
      onClose();
    } catch (err) {
      setError({
        message: isAuthError(err)
          ? "Sign in to save trips to your collections."
          : (err as Error).message,
        needAuth: isAuthError(err),
      });
    } finally {
      setBusy(false);
    }
  }

  async function removeBookmark() {
    setBusy(true);
    setError(null);
    try {
      await api(
        path + "/save",
        "DELETE",
        { collection: currentCollection || "Saved" },
        { redirectOn401: false },
      );
      onSaved();
      onClose();
    } catch (err) {
      setError({
        message: isAuthError(err)
          ? "Sign in to manage your saved trips."
          : (err as Error).message,
        needAuth: isAuthError(err),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Save to collection" onClose={onClose}>
      <form onSubmit={submitSave} className="tt-modal-form">
        <div className="tt-modal-chips" role="group" aria-label="Quick collections">
          {QUICK_COLLECTIONS.map((preset) => {
            const active = name.trim().toLowerCase() === preset.toLowerCase();
            return (
              <button
                key={preset}
                type="button"
                className={active ? "tt-modal-chip active" : "tt-modal-chip"}
                aria-pressed={active}
                onClick={() => setName(preset)}
              >
                {preset}
              </button>
            );
          })}
        </div>
        <label>
          Collection name
          <input
            ref={inputRef}
            name="collection"
            value={name}
            maxLength={60}
            required
            placeholder="e.g. Himalayan Treks"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {error && (
          <div className="tt-modal-alert" role="alert">
            <span>{error.message}</span>
            {error.needAuth && (
              <Link href="/login" className="cta" onClick={onClose}>
                Sign in
              </Link>
            )}
          </div>
        )}
        <div className="tt-modal-actions">
          {currentCollection && (
            <button
              type="button"
              className="tt-btn-danger"
              disabled={busy}
              onClick={removeBookmark}
            >
              Remove saved
            </button>
          )}
          <div className="tt-modal-actions-right">
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </button>
            <button type="submit" className="cta" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function ReportModal({
  targetPath,
  onClose,
}: {
  targetPath: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<{ message: string; needAuth: boolean } | null>(
    null,
  );
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError({ message: "Please share why you are reporting this.", needAuth: false });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api(
        targetPath + "/report",
        "POST",
        { reason: trimmed },
        { redirectOn401: false },
      );
      setSent(true);
    } catch (err) {
      setError({
        message: isAuthError(err)
          ? "Sign in to submit a report."
          : (err as Error).message,
        needAuth: isAuthError(err),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Report content" onClose={onClose}>
      {sent ? (
        <div className="tt-modal-form">
          <p role="status">
            Report submitted. Our moderators will review it shortly.
          </p>
          <div className="tt-modal-actions">
            <div className="tt-modal-actions-right">
              <button type="button" className="cta" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={submitReport} className="tt-modal-form">
          <div className="tt-modal-chips" role="group" aria-label="Common reasons">
            {REPORT_REASONS.map((preset) => {
              const active = reason.trim() === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  className={active ? "tt-modal-chip active" : "tt-modal-chip"}
                  aria-pressed={active}
                  onClick={() => setReason(preset)}
                >
                  {preset}
                </button>
              );
            })}
          </div>
          <label>
            Reason
            <textarea
              ref={inputRef}
              name="reason"
              value={reason}
              maxLength={500}
              required
              placeholder="Tell us what needs attention"
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          {error && (
            <div className="tt-modal-alert" role="alert">
              <span>{error.message}</span>
              {error.needAuth && (
                <Link href="/login" className="cta" onClick={onClose}>
                  Sign in
                </Link>
              )}
            </div>
          )}
          <div className="tt-modal-actions">
            <div className="tt-modal-actions-right">
              <button
                type="button"
                className="btn-secondary"
                disabled={busy}
                onClick={onClose}
              >
                Cancel
              </button>
              <button type="submit" className="cta" disabled={busy}>
                {busy ? "Sending…" : "Submit report"}
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}

function ShareLinkModal({
  url,
  onClose,
}: {
  url: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <Modal title="Share this link" onClose={onClose}>
      <div className="tt-modal-form">
        <label>
          Trip link
          <input ref={inputRef} readOnly value={url} />
        </label>
        <div className="tt-modal-actions">
          <div className="tt-modal-actions-right">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="cta"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                } catch {
                  inputRef.current?.select();
                }
              }}
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function Action({
  path,
  method = "PUT",
  body,
  children,
  after,
  className,
  onError,
}: {
  path: string;
  method?: string;
  body?: unknown;
  children: ReactNode;
  after?: () => void;
  className?: string;
  onError?: (err: { message: string; needAuth: boolean }) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<{
    message: string;
    needAuth: boolean;
  } | null>(null);

  return (
    <>
      <button
        disabled={busy}
        type="button"
        className={className}
        onClick={async () => {
          setBusy(true);
          setLocalError(null);
          try {
            await api(path, method, body, { redirectOn401: false });
            if (after) after();
            else router.refresh();
          } catch (e) {
            const detail = {
              message: isAuthError(e)
                ? "Sign in to continue."
                : (e as Error).message,
              needAuth: isAuthError(e),
            };
            if (onError) onError(detail);
            else setLocalError(detail);
          } finally {
            setBusy(false);
          }
        }}
      >
        {children}
      </button>
      {!onError && localError && (
        <InlineNotice
          message={localError.message}
          needAuth={localError.needAuth}
          onDismiss={() => setLocalError(null)}
        />
      )}
    </>
  );
}

export function Vote({
  path,
  value,
  score,
  onError,
}: {
  path: string;
  value: number;
  score: number;
  onError?: (err: { message: string; needAuth: boolean }) => void;
}) {
  const [mine, setMine] = useState(value),
    [sending, setSending] = useState(false);
  const [localError, setLocalError] = useState<{
    message: string;
    needAuth: boolean;
  } | null>(null);

  async function vote(direction: number) {
    const next = direction === mine ? 0 : direction;
    setSending(true);
    setMine(next);
    setLocalError(null);
    try {
      await api(path + "/vote", "PUT", { value: next }, { redirectOn401: false });
    } catch (e) {
      setMine(mine);
      const detail = {
        message: isAuthError(e)
          ? "Sign in to vote on stories."
          : (e as Error).message,
        needAuth: isAuthError(e),
      };
      if (onError) onError(detail);
      else setLocalError(detail);
    } finally {
      setSending(false);
    }
  }
  return (
    <>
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
      {!onError && localError && (
        <InlineNotice
          message={localError.message}
          needAuth={localError.needAuth}
          onDismiss={() => setLocalError(null)}
        />
      )}
    </>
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
  const [saveOpen, setSaveOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    needAuth: boolean;
  } | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  if (hidden) return <p>Hidden from your feed.</p>;
  return (
    <>
      {post.post_type === "Poll" &&
        post.extras.options?.map((label, i) => (
          <div className="poll" key={i}>
            <Action
              path={path + "/poll"}
              body={{ choice: i }}
              after={reload}
              onError={setNotice}
            >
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
            onError={setNotice}
          />
        )}
        <Link aria-label="Discussion" href={"/" + path + "#discussion"}>
          <MessageCircle />
          {stats?.comments || 0}
        </Link>
        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setSaveOpen(true);
          }}
          title={stats?.collection}
        >
          <Bookmark fill={stats?.collection ? "currentColor" : "none"} />
          {stats?.collection ? "Saved" : "Save"}
        </button>
        <button
          type="button"
          onClick={async () => {
            const url = location.origin + "/" + path;
            try {
              if (navigator.share) {
                await navigator.share({ url });
              } else {
                await navigator.clipboard.writeText(url);
                setCopied(true);
              }
            } catch (err) {
              if ((err as Error)?.name !== "AbortError") {
                setShareUrl(url);
              }
            }
          }}
        >
          {copied ? <Check /> : <Share2 />}
          {copied ? "Copied" : "Share"}
        </button>
        <button
          type="button"
          aria-label="Report post"
          onClick={() => {
            setNotice(null);
            setReportOpen(true);
          }}
        >
          <Flag />
        </button>
        <Action
          path="me/relationships"
          body={{ kind: "hide", target: post.id }}
          after={() => {
            setHidden(true);
            router.refresh();
          }}
          onError={setNotice}
        >
          <EyeOff aria-label="Hide post" />
        </Action>
      </div>
      {notice && (
        <InlineNotice
          message={notice.message}
          needAuth={notice.needAuth}
          onDismiss={() => setNotice(null)}
        />
      )}
      {saveOpen && (
        <SaveCollectionModal
          path={path}
          currentCollection={stats?.collection}
          onClose={() => setSaveOpen(false)}
          onSaved={() => {
            reload();
            router.refresh();
          }}
        />
      )}
      {reportOpen && (
        <ReportModal targetPath={path} onClose={() => setReportOpen(false)} />
      )}
      {shareUrl && (
        <ShareLinkModal url={shareUrl} onClose={() => setShareUrl(null)} />
      )}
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
    [editingId, setEditingId] = useState<string | null>(null),
    [editBody, setEditBody] = useState(""),
    [savingEdit, setSavingEdit] = useState(false),
    [reportTarget, setReportTarget] = useState<string | null>(null),
    [error, setError] = useState(""),
    [needAuth, setNeedAuth] = useState(false);
  const path = "posts/" + post.id;
  const load = useCallback(
    () =>
      api(path + "/comments")
        .then(setComments)
        .catch((e) => {
          setError(e.message);
          setNeedAuth(isAuthError(e));
        }),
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
            await api(
              path + "/comments",
              "POST",
              {
                parent_id: parent,
                body: new FormData(form).get("body"),
              },
              { redirectOn401: false },
            );
            form.reset();
            setReply(null);
            setError("");
            setNeedAuth(false);
            await load();
            reload();
          } catch (e) {
            setError((e as Error).message);
            setNeedAuth(isAuthError(e));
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
        const isEditing = editingId === c.id;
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
            {isEditing ? (
              <form
                className="tt-inline-edit"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const next = editBody.trim();
                  if (!next) return;
                  setSavingEdit(true);
                  try {
                    await api(
                      url,
                      "PATCH",
                      { body: next },
                      { redirectOn401: false },
                    );
                    setEditingId(null);
                    setError("");
                    setNeedAuth(false);
                    await load();
                  } catch (err) {
                    setError((err as Error).message);
                    setNeedAuth(isAuthError(err));
                  } finally {
                    setSavingEdit(false);
                  }
                }}
              >
                <textarea
                  value={editBody}
                  maxLength={4000}
                  required
                  aria-label="Edit comment"
                  onChange={(e) => setEditBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      setEditingId(null);
                    }
                  }}
                />
                <div className="tt-inline-edit-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={savingEdit}
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="cta" disabled={savingEdit}>
                    {savingEdit ? "Saving…" : "Save"}
                  </button>
                </div>
              </form>
            ) : (
              <p>{c.deleted ? "[removed]" : c.body}</p>
            )}
            {!c.deleted && (
              <div className="interactions">
                <Vote
                  path={url}
                  value={c.vote}
                  score={c.score}
                  onError={(d) => {
                    setError(d.message);
                    setNeedAuth(d.needAuth);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setReply(reply === c.id ? null : c.id)}
                >
                  Reply
                </button>
                <button type="button" onClick={() => setReportTarget(url)}>
                  Report
                </button>
                {uid === c.author_id && !isEditing && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(c.id);
                        setEditBody(c.body);
                      }}
                    >
                      Edit
                    </button>
                    <Action
                      path={url}
                      method="DELETE"
                      after={load}
                      onError={(d) => {
                        setError(d.message);
                        setNeedAuth(d.needAuth);
                      }}
                    >
                      Delete
                    </Action>
                  </>
                )}
                {mod && (
                  <Action
                    path={url + "/moderate"}
                    body={{ decision: "remove" }}
                    after={load}
                    onError={(d) => {
                      setError(d.message);
                      setNeedAuth(d.needAuth);
                    }}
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
              onError={(d) => {
                setError(d.message);
                setNeedAuth(d.needAuth);
              }}
            >
              {decision}
            </Action>
          ))}
        </div>
      )}
      <h2>Discussion</h2>
      {composer(null)}
      <InlineNotice
        message={error}
        needAuth={needAuth}
        onDismiss={() => {
          setError("");
          setNeedAuth(false);
        }}
      />
      <select
        aria-label="Comment order"
        onChange={(e) => setSort(e.target.value)}
      >
        {["Best", "Latest", "Oldest"].map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      {thread(null)}
      {reportTarget && (
        <ReportModal
          targetPath={reportTarget}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
