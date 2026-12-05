import {getCurrentSessionUser} from "../../../src/features/auth/http-session";
import {getReadingNotice} from "../../../src/features/bible-reading/notice";
import type { Metadata } from "next";
import { BibleReadingPage } from "../../../components/bible-reading/BibleReadingPage";
import { todayInSeoul } from "../../../src/features/challenge/date";

export const metadata: Metadata = { title: "성경통독" };

export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string;sharing?:string;compose?:string }> }) {
  const { date,sharing,compose } = await searchParams;
  const [user,notice]=await Promise.all([getCurrentSessionUser(),getReadingNotice()]);
  return <BibleReadingPage key={`${date??""}:${sharing??""}:${compose==="1"}`} compose={compose==="1"} targetSharing={sharing} today={todayInSeoul()} initialDate={date} isAdmin={user?.role==="admin"} notice={notice} />;
}
