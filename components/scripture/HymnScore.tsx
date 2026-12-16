import type { Hymn } from "../../src/content/scripture-library";

export function HymnScore({ hymn }: { hymn: Hymn }) {
  const title = `${hymn.number}장 ${hymn.title}`;
  return <div className="scripture-score card">
    <div className="scripture-score-viewport" tabIndex={0} aria-label={title + " 악보"} role="region">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/scripture/hymn-score/${hymn.files[0]}`} alt={title + " 악보"} style={{ width: "100%" }} />
    </div>
  </div>;
}
