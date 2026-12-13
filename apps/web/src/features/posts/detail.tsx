import type { Story } from "./schema";
import Image from "next/image";
export function Detail({ item }: { item: Story }) {
  const source = item.reddit_story_sources;
  return (
    <article>
      <div className="place">
        {item.origin && item.origin + " → "}
        {item.destination}
      </div>
      <h1>{item.title}</h1>
      <p>
        {item.profiles.display_name}{" "}
        {item.published_at &&
          " · " + new Date(item.published_at).toLocaleDateString("en-GB")}
      </p>
      {source && (
        <p>
          From r/{source.subreddit}
          {source.posted_on && " · " + source.posted_on} ·{" "}
          <a href={source.url} target="_blank" rel="noopener noreferrer">
            Read the original Reddit thread
          </a>
        </p>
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
