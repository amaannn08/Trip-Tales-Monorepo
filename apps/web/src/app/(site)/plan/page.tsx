import { requireUser } from "@/features/auth";
import { plans } from "@/features/planning";
import { Planner } from "@/features/planning/planner";
export default async function Page() {
  const user = await requireUser("/plan");
  const items = await plans(user.id, "GET", "", "", {});
  return <Planner items={Array.isArray(items) ? items : []} />;
}
