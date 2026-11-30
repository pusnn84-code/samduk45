import { PastoralAdmin } from "../../../components/pastoral/PastoralAdmin";
import { getCurrentSessionUser } from "../../../src/features/auth/http-session";
import { memberLeaderReportAccess } from "../../../src/features/pastoral/access";
export const dynamic = "force-dynamic";
export default async function PastoralAdminPage({ searchParams }: { searchParams: Promise<{ id?: string; unreviewed?: string }> }) {
  const [query, user] = await Promise.all([searchParams, getCurrentSessionUser()]);
  const canSubmit = user?.role === "admin" && (await memberLeaderReportAccess(user)).visible;
  const id = typeof query.id === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(query.id) ? query.id : "";
  return <><PastoralAdmin initialId={id} initialUnreviewed={query.unreviewed === "1"} canSubmit={canSubmit} /></>;
}
