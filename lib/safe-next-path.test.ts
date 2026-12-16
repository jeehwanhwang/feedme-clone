import { describe, expect, it } from "vitest";

import { safeNextPath } from "./safe-next-path";

describe("safeNextPath", () => {
  it("같은 사이트 안의 경로는 그대로 돌려준다", () => {
    expect(safeNextPath("/settings")).toBe("/settings");
    expect(safeNextPath("/settings?tab=1#a")).toBe("/settings?tab=1#a");
  });

  it("외부 주소와 스킴 상대 주소는 기본값으로 바꾼다", () => {
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("javascript:alert(1)")).toBe("/");
  });

  it("문자열이 아니거나 비어 있으면 기본값을 쓴다", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined, "/home")).toBe("/home");
    expect(safeNextPath("")).toBe("/");
  });
});
