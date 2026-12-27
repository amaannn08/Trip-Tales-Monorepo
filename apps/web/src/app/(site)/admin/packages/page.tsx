import Link from "next/link";
import { requireUser } from "@/features/auth";
import {
  isAdmin,
  listManageableAgents,
  listManageablePackages,
} from "@/features/agents";
import { AdminPackagesView } from "@/features/agents/admin-view";

export default async function AdminPackagesPage() {
  const user = await requireUser("/admin/packages");
  const siteAdmin = isAdmin(user.id);
  const agents = await listManageableAgents(user.id);

  if (!siteAdmin && agents.length === 0) {
    return (
      <section className="box">
        <h1>Partner & Admin Access Required</h1>
        <p>
          This portal is restricted to Trip Tales administrators and onboarded
          travel agent owners.
        </p>
        <Link href="/packages" className="cta">
          Browse verified packages
        </Link>
      </section>
    );
  }

  const packages = await listManageablePackages(
    user.id,
    agents.map((a) => a.id),
  );

  return (
    <AdminPackagesView
      initialAgents={agents}
      initialPackages={packages}
      isSiteAdmin={siteAdmin}
    />
  );
}
