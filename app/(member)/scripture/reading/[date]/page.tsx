import Link from "next/link";
import { notFound } from "next/navigation";
import { BiblePassageReader } from "../../../../../components/scripture/BibleReader";
import { getReadingPassage } from "../../../../../src/features/bible-reading/passage";
import { getBibleReadingChapters } from "../../../../../src/content/bible-reading-links";

import {ScriptureNavigation} from "../../../../../components/scripture/ScriptureNavigation";
import {chapterNeighbors,readingNeighbors} from "../../../../../src/content/scripture-navigation";

export const metadata = { title: "성경통독 본문" };

export default async function ReadingPassagePage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const passage=await getReadingPassage(date);
  if(!passage)notFound();
  const references=getBibleReadingChapters(passage.title);
  return <>
    <Link className="scripture-back" href={`/bible-reading?date=${date}`}>‹ 성경통독으로 돌아가기</Link>
    <p className="scripture-hint">{Number(date.slice(5, 7))}월 {Number(date.slice(8, 10))}일 통독 본문</p>
    <BiblePassageReader key={date} title={passage.title} chapters={passage.chapters} showChapters readingDate={date} />
    <ScriptureNavigation neighbors={readingNeighbors({previous:chapterNeighbors(references[0].book,references[0].chapter).previous,next:chapterNeighbors(references[references.length-1].book,references[references.length-1].chapter).next},date)} label="성경 장 이동" unit={references.every(ref=>ref.book===19)?"편":"장"} readingDate={date}/>
  </>;
}
