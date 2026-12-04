import { PrayerQuestionHub } from "../../../components/questions/PrayerQuestionHub";
export default async function QuestionsPage({searchParams}:{searchParams:Promise<{id?:string;tab?:string}>}) {
 const {id,tab}=await searchParams;
 const initialId=id&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)?id:null;
 return <main className="shell"><PrayerQuestionHub key={initialId??tab??"prayer"} initialId={initialId} initialTab={initialId||tab==="questions"?"questions":"prayer"}/></main>;
}
