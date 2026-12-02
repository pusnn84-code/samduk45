import Link from "next/link";
import { SupplementaryHymnal } from "../../../../components/scripture/SupplementaryHymnal";
import { getCurrentSessionUser } from "../../../../src/features/auth/http-session";

export const metadata = { title: "삼덕교회 보조찬송가" };

export default async function SupplementaryHymnalPage() {
  const user = await getCurrentSessionUser();
  return <>
    <Link className="scripture-back" href="/scripture">‹ 성경 찬송가</Link>
    <h2>삼덕교회 보조찬송가</h2>
    <SupplementaryHymnal isAdmin={user?.role === "admin"} />
  </>;
}
