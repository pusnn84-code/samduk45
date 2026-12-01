"use client";

import { FormEvent, useState } from "react";
import { fetchJson } from "../../src/lib/fetch-json";
import { prayerDisclosure, prayerVisibilityLabels } from "../../src/features/prayer-requests/visibility";

export function PrayerRequestForm({ onSubmitted }: { onSubmitted?: () => void } = {}) {
  const [content, setContent] = useState("");
  const [visibility,setVisibility]=useState<"private" | "public">("private");
  const [anonymous,setAnonymous]=useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !content.trim()) return;

    setBusy(true);
    setMessage("");
    setError("");

    try {
      await fetchJson("/api/prayer-requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content, visibility: prayerDisclosure(visibility, anonymous) }),
      });

      setContent("");
      setVisibility("private");
      setAnonymous(false);
      setMessage("기도요청이 전달되었습니다.");
      onSubmitted?.();
    } catch (error) {
      setError(error instanceof Error && error.name === "TimeoutError"
        ? "전송 결과를 확인하지 못했습니다. 내 기도요청 목록을 확인해 주세요."
        : "기도요청을 전달하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card prayer-request-form" onSubmit={submit}>
      <fieldset className="prayer-visibility-options" disabled={busy}><legend>공개 범위 선택</legend>
        {(["private","public"] as const).map(value=><label key={value}><input type="radio" name="prayer-visibility" value={value} checked={visibility===value} onChange={()=>setVisibility(value)}/>{prayerVisibilityLabels[value]}</label>)}
        <label><input type="checkbox" checked={anonymous} onChange={event=>setAnonymous(event.target.checked)}/>무명</label>
      </fieldset>
      <label>
        <span className="sr-only">기도 요청 내용</span>
        <textarea
          required
          maxLength={10000}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="기도가 필요한 내용을 입력해 주세요."
          aria-label="기도 요청 내용"
        />
      </label>
      <div className="prayer-request-actions">
        <span className="helper-text">{content.length.toLocaleString()} / 10,000</span>
        <button
          className="primary-button"
          type="submit"
          disabled={busy || !content.trim()}
        >
          {busy ? "접수 중…" : "접수"}
        </button>
      </div>
      {message && <p className="success-text" role="status">{message}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
    </form>
  );
}
