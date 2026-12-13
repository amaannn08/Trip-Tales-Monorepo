import { MountainSnow, Plane } from "lucide-react";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main>
      <aside>
        <div className="brand">
          <MountainSnow size={36} />
          Trip Tales
        </div>
        <div className="journey" aria-hidden>
          <svg viewBox="0 0 500 180">
            <path
              d="M-10 140 Q120 170 220 85 C310 0 315 150 228 110 Q168 70 428 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeDasharray="6 7"
            />
          </svg>
          <Plane size={36} />
        </div>
        <div className="caption">
          Every trip has
          <br />a <em>story.</em>
        </div>
      </aside>
      <section>
        <div className="panel">{children}</div>
      </section>
    </main>
  );
}
