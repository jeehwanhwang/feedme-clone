import { describe, expect, test } from "vitest";

import { buildPayload, formatPublished, LINK_LIMIT, planLlmHandoff, toFilename } from "./export";

describe("buildPayload", () => {
  test("프롬프트가 있으면 빈 줄을 두고 본문 앞에 붙인다", () => {
    expect(buildPayload("요약해줘", "# 제목\n본문")).toBe("요약해줘\n\n# 제목\n본문");
  });
  test("프롬프트가 없거나 공백이면 본문만 돌려준다", () => {
    expect(buildPayload("", "본문")).toBe("본문");
    expect(buildPayload("   ", "본문")).toBe("본문");
  });
});

describe("planLlmHandoff", () => {
  test("짧은 글은 query에 담은 링크로 연다", () => {
    const t = planLlmHandoff("ChatGPT", "요약해줘\n\n안녕");
    expect(t.mode).toBe("link");
    expect(t.url.startsWith("https://chatgpt.com/?q=")).toBe(true);
    expect(decodeURIComponent(t.url.split("?q=")[1])).toBe("요약해줘\n\n안녕");
  });
  test("Claude는 /new?q= 링크를 쓴다", () => {
    expect(planLlmHandoff("Claude", "hi").url).toBe("https://claude.ai/new?q=hi");
  });
  test("한도를 넘으면 전체 본문을 클립보드로 보내고 빈 새 채팅을 연다", () => {
    const text = "가".repeat(5000);
    const t = planLlmHandoff("Claude", text);
    expect(t.mode).toBe("clipboard");
    if (t.mode === "clipboard") {
      expect(t.text).toBe(text);
      expect(t.url).toBe("https://claude.ai/new");
    }
  });
  test("링크 길이가 정확히 한도면 링크, 1자 넘으면 클립보드", () => {
    const base = "https://chatgpt.com/?q=".length;
    expect(planLlmHandoff("ChatGPT", "a".repeat(LINK_LIMIT - base)).mode).toBe("link");
    expect(planLlmHandoff("ChatGPT", "a".repeat(LINK_LIMIT - base + 1)).mode).toBe("clipboard");
  });
});

describe("toFilename", () => {
  test("제목에서 .md 파일명을 만든다", () => {
    expect(toFilename("React 서버 컴포넌트, 1년 동안 써 보고")).toBe("react-서버-컴포넌트-1년-동안-써-보고.md");
  });
  test("파일명에 쓸 수 없는 문자를 걷어내고 비면 page로 둔다", () => {
    expect(toFilename('a/b:c*?"<>|')).toBe("abc.md");
    expect(toFilename("???")).toBe("page.md");
  });
});

describe("formatPublished", () => {
  test("ISO 날짜를 한국어로 표기한다", () => {
    expect(formatPublished("2026-11-28T00:00:00+00:00")).toBe("2026년 11월 28일");
  });
  test("해석할 수 없으면 빈 문자열", () => {
    expect(formatPublished("")).toBe("");
    expect(formatPublished("어제")).toBe("");
  });
});
