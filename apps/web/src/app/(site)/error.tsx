"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty">
      <p>We couldn’t load this page.</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
