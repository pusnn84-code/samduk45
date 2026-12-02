"use client";

import { useEffect, useState } from "react";
const API = "/api/scripture/supplementary-hymnal";
const CHUNK = 2 * 1024 * 1024;
const LIMIT = 25 * 1024 * 1024;
type Book = { id: string; size: number; parts: number };

export function SupplementaryHymnal({ isAdmin }: { isAdmin: boolean }) {
  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    fetch(API, { cache: "no-store" }).then(async r => {
      if (!r.ok) throw Error();
      const value = await r.json();
      if (active) setBook(value.file);
    }).catch(() => { if (active) setMessage("찬송가 정보를 불러오지 못했습니다."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  async function open() {
    if (!book || busy) return;
    setBusy(true); setMessage("악보를 불러오는 중입니다.");
    try {
      const buffers: ArrayBuffer[] = [];
      for (let part = 0; part < book.parts; part++) {
        const r = await fetch(API + "?" + new URLSearchParams({ id: book.id, part: String(part) }), { cache: "no-store" });
        if (!r.ok) throw Error();
        buffers.push(await r.arrayBuffer());
      }
      const pdf = new Blob(buffers, { type: "application/pdf" });
      if (pdf.size !== book.size) throw Error();
      setUrl(URL.createObjectURL(pdf)); setMessage("준비되었습니다. 아래에서 악보를 열거나 저장하세요.");
    } catch { setMessage("악보를 불러오지 못했습니다. 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  async function upload() {
    if (!file || busy) return;
    setBusy(true); setMessage(""); setUrl("");
    try {
      if (file.size < 5 || file.size > LIMIT || !file.name.toLowerCase().endsWith(".pdf") || await file.slice(0, 5).text() !== "%PDF-") {
        setMessage("25MB 이하의 PDF 파일을 선택해 주세요."); return;
      }
      const id = crypto.randomUUID(), parts = Math.ceil(file.size / CHUNK);
      let published = false;
      for (let part = 0; part < parts; part++) {
        setMessage("원본 등록 중 (" + (part + 1) + "/" + parts + ")");
        const r = await fetch(API + "?" + new URLSearchParams({ id, size: String(file.size), part: String(part) }), {
          method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file.slice(part * CHUNK, (part + 1) * CHUNK)
        });
        if (!r.ok) throw Error();
        published = (await r.json()).published;
      }
      if (!published) throw Error();
      setBook({ id, size: file.size, parts }); setFile(null); setMessage("보조찬송가를 등록했습니다.");
    } catch { setMessage("등록하지 못했습니다. 기존에 등록된 찬송가는 유지됩니다."); }
    finally { setBusy(false); }
  }
  return <section className="card" style={{ padding: 16 }}>
    <p>삼덕교회 보조찬송가 3집 · 2012년 9월</p>
    <p className="scripture-hint">원본 PDF · 제목별, 주제별, 코드별 목차와 악보</p>
    {!loading && !book && <p>아직 등록된 보조찬송가가 없습니다.</p>}
    {loading && <p role="status">자료를 확인하는 중입니다.</p>}
    {book && <button type="button" className="primary-button" disabled={busy} onClick={() => void open()}>보조찬송가 불러오기</button>}
    {url && <div className="scripture-score-tools"><a className="scripture-more" href={url} target="_blank" rel="noopener noreferrer">PDF 열기</a><a className="scripture-more" href={url} download="삼덕교회보조찬송가.pdf">PDF 저장</a></div>}
    {isAdmin && <div style={{ marginTop: 20 }}>
      <h3>관리자: 보조찬송가 원본 등록</h3>
      <label>PDF 선택 (25MB 이하)<input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
      <button type="button" className="primary-button" disabled={!file || busy} onClick={() => void upload()}>원본 등록하기</button>
    </div>}
    {message && <p role="status">{message}</p>}
  </section>;
}
