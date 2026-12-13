import { requireUser } from "@/features/auth";
import { Assistant } from "@/features/assistant/chat";
export default async function Ask() {
  await requireUser("/ask");
  return <Assistant hosted={process.env.AI_FALLBACK_ENABLED === "true"} />;
}
