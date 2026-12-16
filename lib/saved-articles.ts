import type { SupabaseClient } from "@supabase/supabase-js";

export type ArticleInput = {
  url: string;
  title: string;
  author: string;
  domain: string;
  published: string;
  markdown: string;
};

export type SavedArticle = ArticleInput & { id: string; saved_at: string };

export type SaveOutcome = "created" | "updated" | "failed";

/** save_article는 새 행을 만들었으면 true, 같은 URL의 기존 행을 갱신했으면 false를 돌려준다. */
export async function saveArticle(
  client: Pick<SupabaseClient, "rpc">,
  input: ArticleInput,
): Promise<SaveOutcome> {
  try {
    const { data, error } = await client.rpc("save_article", {
      p_url: input.url,
      p_title: input.title,
      p_author: input.author,
      p_domain: input.domain,
      p_published: input.published,
      p_markdown: input.markdown,
    });
    if (error || typeof data !== "boolean") return "failed";
    return data ? "created" : "updated";
  } catch {
    return "failed";
  }
}

/** 비로그인 사용자가 저장을 누르면 로그인 뒤 홈에서 같은 URL을 다시 변환하도록 보내는 링크. */
export function restoreLoginHref(url: string): string {
  const restore = `/?url=${encodeURIComponent(url)}`;
  return `/auth/login?next=${encodeURIComponent(restore)}`;
}

/** 목록과 상세에서 쓰는 저장 날짜. 한국 시간 기준 "2026년 12월 16일". */
export function formatSavedAt(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(d);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("year")}년 ${pick("month")}월 ${pick("day")}일`;
}
