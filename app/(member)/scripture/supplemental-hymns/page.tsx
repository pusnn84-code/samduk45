import Link from "next/link";
import {SupplementalHymnCatalog} from "../../../../components/scripture/SupplementalHymnCatalog";
export const metadata={title:"보조찬송가"};
export default function SupplementalHymnsPage(){return <><Link className="scripture-back" href="/scripture">‹ 성경 찬송가</Link><SupplementalHymnCatalog/></>;}

