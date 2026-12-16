import { extractMarkdown } from "@/lib/server/extract";
import { fetchPage } from "@/lib/server/fetch-page";
import { parseHttpUrl } from "@/lib/parse-url";

export const maxDuration = 30;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_url" }, { status: 400 });
  }
  const raw = typeof (body as { url?: unknown })?.url === "string" ? (body as { url: string }).url : "";
  if (!parseHttpUrl(raw)) {
    return Response.json({ error: "invalid_url" }, { status: 400 });
  }

  let page;
  try {
    page = await fetchPage(raw);
  } catch {
    return Response.json({ error: "fetch_failed" }, { status: 502 });
  }

  try {
    const extracted = await extractMarkdown(page.html, page.finalUrl);
    if (!extracted) return Response.json({ error: "extract_failed" }, { status: 422 });
    return Response.json(extracted);
  } catch {
    return Response.json({ error: "extract_failed" }, { status: 422 });
  }
}
