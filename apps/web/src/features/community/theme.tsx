"use client";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
export function Theme() {
  const [mode, setMode] = useState("system");
  useEffect(() => {
    const saved = localStorage.getItem("theme") || "system";
    document.documentElement.dataset.theme = saved;
    requestAnimationFrame(() => setMode(saved));
  }, []);
  return (
    <button
      type="button"
      className="icon-btn"
      title={"Theme: " + mode}
      aria-label={"Theme: " + mode}
      onClick={() => {
        const next =
          mode === "light" ? "dark" : mode === "dark" ? "system" : "light";
        localStorage.setItem("theme", next);
        document.documentElement.dataset.theme = next;
        setMode(next);
      }}
    >
      {mode === "dark" ? <Sun /> : <Moon />}
    </button>
  );
}
