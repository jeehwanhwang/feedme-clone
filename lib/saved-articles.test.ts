import { expect, test, vi } from "vitest";

import { restoreLoginHref, saveArticle } from "@/lib/saved-articles";
import { safeNextPath } from "@/lib/safe-next-path";
import { isProtected } from "@/lib/supabase/proxy";

const input = {
  url: "https://example.com/a?x=1&y=2",
  title: "테스트 글",
  author: "박서연",
  domain: "example.com",
  published: "2026-11-28T00:00:00Z",
  markdown: "## 소제목\n\n본문",
};

test("새 글이면 created를 돌려주고, 기사 필드를 save_article에 넘긴다", async () => {
  const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
  expect(await saveArticle({ rpc }, input)).toBe("created");
  expect(rpc).toHaveBeenCalledWith("save_article", {
    p_url: "https://example.com/a?x=1&y=2",
    p_title: "테스트 글",
    p_author: "박서연",
    p_domain: "example.com",
    p_published: "2026-11-28T00:00:00Z",
    p_markdown: "## 소제목\n\n본문",
  });
});

test("이미 저장한 URL이면 updated를 돌려준다", async () => {
  const rpc = vi.fn().mockResolvedValue({ data: false, error: null });
  expect(await saveArticle({ rpc }, input)).toBe("updated");
});

test("저장 요청이 오류를 돌려주거나 던지면 failed다", async () => {
  const failing = vi.fn().mockResolvedValue({ data: null, error: { message: "boom" } });
  expect(await saveArticle({ rpc: failing }, input)).toBe("failed");
  const throwing = vi.fn().mockRejectedValue(new Error("network"));
  expect(await saveArticle({ rpc: throwing }, input)).toBe("failed");
});

test("비로그인 저장용 로그인 링크는 로그인 뒤 같은 URL을 홈에서 복원하는 경로를 담는다", () => {
  const href = restoreLoginHref(input.url);
  const login = new URL(href, "http://localhost");
  expect(login.pathname).toBe("/auth/login");

  // 로그인 화면이 next를 safeNextPath로 거른 뒤에도 경로와 url 값이 그대로 남아야 한다.
  const next = safeNextPath(login.searchParams.get("next"));
  const restored = new URL(next, "http://localhost");
  expect(restored.pathname).toBe("/");
  expect(restored.searchParams.get("url")).toBe(input.url);
});

test("/saved와 그 하위 경로는 로그인한 사용자에게만 열린다", () => {
  expect(isProtected("/saved")).toBe(true);
  expect(isProtected("/saved/3f2a")).toBe(true);
  expect(isProtected("/settings")).toBe(true);
  expect(isProtected("/")).toBe(false);
  expect(isProtected("/savedx")).toBe(false);
});
