import { requireUser } from "@/features/auth";
import { Assistant } from "@/features/assistant/chat";

export default async function Ask({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireUser("/ask");
  const { q } = await searchParams;
  const hosted =
    Boolean(process.env.GEMINI_API_KEY?.trim()) ||
    process.env.AI_FALLBACK_ENABLED === "true";
  const initialQuery = q?.trim() || "";
  return (
    <div className="ask-workspace">
      <Assistant
        key={initialQuery || "ask-default"}
        hosted={hosted}
        initialQuery={initialQuery}
      />
    </div>
  );
}
