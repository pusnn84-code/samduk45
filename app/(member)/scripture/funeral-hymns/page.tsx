import Link from "next/link";
import {FuneralHymnCatalog} from "../../../../components/scripture/FuneralHymnCatalog";
export const metadata={title:"장례찬송가"};
export default function FuneralHymnsPage(){return <><Link className="scripture-back" href="/scripture">‹ 성경 찬송가</Link><FuneralHymnCatalog/></>;}
