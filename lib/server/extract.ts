import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

export type Extracted = {
  title: string;
  author: string;
  domain: string;
  published: string;
  markdown: string;
};

/** HTML에서 본문을 Markdown으로 추출한다. 읽을 만한 본문이 없으면 null. */
export async function extractMarkdown(html: string, url: string): Promise<Extracted | null> {
  const { document } = parseHTML(html);
  const result = await Defuddle(document as unknown as Document, url, { markdown: true });
  const markdown = (result.content ?? "").trim();
  if (!markdown) return null;
  return {
    title: (result.title ?? "").trim() || new URL(url).hostname,
    author: (result.author ?? "").trim(),
    domain: new URL(url).hostname.replace(/^www\./, ""),
    published: (result.published ?? "").trim(),
    markdown,
  };
}
