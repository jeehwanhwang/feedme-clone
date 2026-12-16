export const PROMPT_PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"] as const;

export type LlmService = "ChatGPT" | "Claude";

/** 링크 전체 길이 한도(가정값). 이 값을 넘으면 클립보드로 넘긴다. */
export const LINK_LIMIT = 8000;

const SERVICES: Record<LlmService, { base: string; link: string }> = {
  ChatGPT: { base: "https://chatgpt.com/", link: "https://chatgpt.com/?q=" },
  Claude: { base: "https://claude.ai/new", link: "https://claude.ai/new?q=" },
};

/** 프롬프트가 있으면 본문 앞에 빈 줄을 두고 붙인다. */
export function buildPayload(prompt: string, markdown: string): string {
  const p = prompt.trim();
  return p ? `${p}\n\n${markdown}` : markdown;
}

export type LlmTarget =
  | { mode: "link"; url: string }
  | { mode: "clipboard"; url: string; text: string };

/** 링크가 한도 이내면 query로, 넘으면 클립보드 + 빈 새 채팅으로 보낸다. 본문은 자르지 않는다. */
export function planLlmHandoff(
  service: LlmService,
  text: string,
  limit: number = LINK_LIMIT,
): LlmTarget {
  const { base, link } = SERVICES[service];
  const url = link + encodeURIComponent(text);
  if (url.length <= limit) return { mode: "link", url };
  return { mode: "clipboard", url: base, text };
}

/** 페이지 제목으로 .md 파일명을 만든다. */
export function toFilename(title: string): string {
  const slug = title
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return `${slug || "page"}.md`;
}

/** 날짜 문자열을 "2026년 11월 28일" 형태로. 해석할 수 없으면 빈 문자열. */
export function formatPublished(value: string): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}
