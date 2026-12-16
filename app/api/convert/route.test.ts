// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

vi.mock("@/lib/server/fetch-page", () => ({ fetchPage: vi.fn() }));
vi.mock("@/lib/server/extract", () => ({ extractMarkdown: vi.fn() }));

import { extractMarkdown } from "@/lib/server/extract";
import { fetchPage } from "@/lib/server/fetch-page";

import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://localhost/api/convert", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

beforeEach(() => vi.resetAllMocks());

test("http(s)가 아닌 주소는 invalid_url 400", async () => {
  for (const url of ["", "ftp://a.com", "그냥 글자", 5]) {
    const res = await post({ url });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid_url" });
  }
  expect((await post("not json")).status).toBe(400);
  expect(fetchPage).not.toHaveBeenCalled();
});

test("가져오기에 실패하면 fetch_failed", async () => {
  vi.mocked(fetchPage).mockRejectedValue(new Error("x"));
  const res = await post({ url: "https://example.com" });
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: "fetch_failed" });
});

test("추출 결과가 없거나 추출이 던지면 extract_failed", async () => {
  vi.mocked(fetchPage).mockResolvedValue({ html: "<html/>", finalUrl: "https://example.com/" });
  vi.mocked(extractMarkdown).mockResolvedValueOnce(null);
  expect(await (await post({ url: "https://example.com" })).json()).toEqual({ error: "extract_failed" });
  vi.mocked(extractMarkdown).mockRejectedValueOnce(new Error("boom"));
  expect(await (await post({ url: "https://example.com" })).json()).toEqual({ error: "extract_failed" });
});

test("성공하면 추출 결과를 그대로 돌려준다", async () => {
  vi.mocked(fetchPage).mockResolvedValue({ html: "<html/>", finalUrl: "https://example.com/a" });
  const data = { title: "t", author: "", domain: "example.com", published: "", markdown: "# t" };
  vi.mocked(extractMarkdown).mockResolvedValue(data);
  const res = await post({ url: "https://example.com/a" });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual(data);
});
