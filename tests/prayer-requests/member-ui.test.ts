import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("member prayer request UI", () => {
  it("contains the send action and success copy", () => {
    const source = readFileSync(
      "components/prayer-requests/PrayerRequestForm.tsx",
      "utf8",
    );
    expect(source).toContain('접수 중…');
    expect(source).toContain("기도요청이 전달되었습니다.");
  });

});
