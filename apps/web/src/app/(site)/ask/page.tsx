import { requireUser } from "@/features/auth";
import { Assistant } from "@/features/assistant/chat";
export default async function Ask() {
  await requireUser("/ask");
  const hosted =
    Boolean(process.env.GEMINI_API_KEY?.trim()) ||
    process.env.AI_FALLBACK_ENABLED === "true";
  return <Assistant hosted={hosted} />;
}
