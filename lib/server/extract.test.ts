// @vitest-environment node
import { expect, test } from "vitest";

import { extractMarkdown } from "./extract";

const article = `<!doctype html><html><head><title>테스트 글 - 사이트</title>
<meta name="author" content="박서연"><meta property="og:title" content="테스트 글">
<meta property="article:published_time" content="2026-11-28T00:00:00Z"></head>
<body><nav><a href="/">홈</a></nav><article><h1>테스트 글</h1>
<p>첫 문단입니다. <a href="https://example.com/doc">문서</a>를 참고하세요. 충분히 긴 본문이 필요하므로 문장을 늘립니다. 서버 컴포넌트는 데이터를 어디서 읽을지 다시 묻게 만듭니다.</p>
<h2>목록</h2><ul><li>하나</li><li>둘</li></ul>
<p>두 번째 문단도 충분히 길게 씁니다. 본문 추출기가 광고와 메뉴를 걷어내고 이 부분만 남겨야 합니다.</p></article>
<footer>© 사이트</footer></body></html>`;

test("본문을 링크·제목·목록이 남은 Markdown으로 추출한다", async () => {
  const r = await extractMarkdown(article, "https://www.example.com/post");
  expect(r).not.toBeNull();
  expect(r!.title).toContain("테스트 글");
  expect(r!.author).toBe("박서연");
  expect(r!.domain).toBe("example.com");
  expect(r!.markdown).toContain("[문서](https://example.com/doc)");
  expect(r!.markdown).toMatch(/^## 목록/m);
  expect(r!.markdown).toMatch(/^- 하나/m);
});

test("읽을 본문이 없으면 null", async () => {
  const r = await extractMarkdown("<html><body><div id='app'></div></body></html>", "https://app.example.com/");
  expect(r).toBeNull();
});
