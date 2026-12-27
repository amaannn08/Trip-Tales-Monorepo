import type { Story } from "./schema";
import Image from "next/image";
import Link from "next/link";
import { MapPin, Sparkles } from "lucide-react";

export function Detail({ item }: { item: Story }) {
  const source = item.reddit_story_sources;
  const extra = item as Story & {
    source_url?: string | null;
    reddit_thread_id?: string | null;
  };
  const isReddit = Boolean(
    source || extra.source_url?.includes("reddit.com") || extra.reddit_thread_id,
  );
  const askQuery = [
    `Plan a trip like "${item.title}" to ${item.destination}`,
    item.duration_days ? `for ${item.duration_days} days` : "",
    item.budget_per_person != null
      ? `with budget ${item.currency} ${item.budget_per_person} per person`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article>
      <div className="detail-header-row">
        <div className="place" style={{ margin: 0 }}>
          <MapPin size={15} />
          {item.origin && item.origin + " → "}
          {item.destination}
        </div>
        {isReddit && <span className="reddit-badge">From Reddit</span>}
      </div>
      <h1>{item.title}</h1>
      <p className="muted">
        {item.profiles.display_name}
        {item.published_at &&
          " · " + new Date(item.published_at).toLocaleDateString("en-GB")}
      </p>
      {source && (
        <div className="detail-reddit-bar">
          <span className="reddit-badge">From Reddit</span>
          <span>
            r/{source.subreddit}
            {source.posted_on && " · " + source.posted_on}
          </span>
          <a href={source.url} target="_blank" rel="noopener noreferrer">
            Read the original Reddit thread
          </a>
        </div>
      )}
      {!source && extra.source_url && (
        <div className="detail-reddit-bar">
          <span className="reddit-badge">From Reddit</span>
          <a href={extra.source_url} target="_blank" rel="noopener noreferrer">
            Read the original Reddit thread
          </a>
        </div>
      )}
      <div className="gallery">
        {item.post_media.map(
          (photo, i) =>
            photo.url && (
              <Image
                key={photo.id}
                alt={item.destination + " photo " + (i + 1)}
                unoptimized
                src={photo.url}
                width={1200}
                height={800}
              />
            ),
        )}
      </div>
      <div className="chips">
        {[
          item.start_date,
          item.end_date,
          item.duration_days && item.duration_days + " days",
          item.budget_per_person != null &&
            item.currency + " " + item.budget_per_person + " per person",
          item.travel_group,
          ...item.transport_modes,
          item.rating && "★ " + item.rating,
        ]
          .filter(Boolean)
          .map((v, i) => (
            <span key={i}>{v}</span>
          ))}
      </div>
      <div className="detail-ask-bar">
        <div>
          <strong>Want a custom version of this trip?</strong>
          <div className="muted" style={{ fontSize: 13 }}>
            Get routes, permits, stays &amp; budget breakdown in English or
            Hinglish.
          </div>
        </div>
        <Link
          className="cta"
          style={{ textDecoration: "none" }}
          href={"/ask?q=" + encodeURIComponent(askQuery)}
        >
          <Sparkles size={15} />
          Ask AI about this trip
        </Link>
      </div>
      <p className="whitespace-pre-wrap">{item.description}</p>
      {source && source.replies.length > 0 && (
        <section>
          <h2>Experiences from the replies</h2>
          {source.replies.map((reply, i) => (
            <p key={reply.url}>
              {reply.summary}{" "}
              <a href={reply.url} target="_blank" rel="noopener noreferrer">
                Read reply {i + 1} on Reddit
              </a>
            </p>
          ))}
        </section>
      )}
      {!source && item.recommendations && (
        <>
          <h2>Tips and recommendations</h2>
          <p>{item.recommendations}</p>
        </>
      )}
      {item.things_to_avoid && (
        <>
          <h2>Things to avoid</h2>
          <p>{item.things_to_avoid}</p>
        </>
      )}
      <div className="chips">
        {item.tags.map((tag) => (
          <a key={tag} href={"/explore?tag=" + encodeURIComponent(tag)}>
            #{tag}
          </a>
        ))}
      </div>
      {item.extras?.days?.map((day, i) => (
        <p key={i}>
          <strong>Day {i + 1}</strong> {day}
        </p>
      ))}
      {item.extras?.expenses?.map((e, i) => (
        <p key={i}>
          {e.label} · {item.currency} {e.amount} / {e.scope}{" "}
          {e.estimated ? "(estimate)" : ""}
        </p>
      ))}
    </article>
  );
}
