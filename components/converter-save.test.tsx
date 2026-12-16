import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Converter } from "@/components/converter";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ rpc }) }));
import { toast } from "sonner";

const rpc = vi.fn();

const result = {
  title: "테스트 글",
  author: "박서연",
  domain: "example.com",
  published: "2026-11-28T00:00:00Z",
  markdown: "## 소제목\n\n본문",
};

function mockApi(body: unknown = result, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  rpc.mockReset();
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});
afterEach(() => vi.unstubAllGlobals());

async function convert(url = "  https://example.com/a  ", props: { signedIn?: boolean } = { signedIn: true }) {
  const user = userEvent.setup();
  render(<Converter {...props} />);
  await user.type(screen.getByLabelText("웹 페이지 URL"), url);
  await user.click(screen.getByRole("button", { name: "Convert to Markdown" }));
  await screen.findByRole("heading", { level: 2, name: "테스트 글" });
  return user;
}

test("저장을 누르면 입력한 URL(앞뒤 공백 제외)과 변환 결과를 저장하고 저장됨으로 바뀐다", async () => {
  mockApi();
  rpc.mockResolvedValue({ data: true, error: null });
  const user = await convert();

  await user.click(screen.getByRole("button", { name: "저장" }));

  expect(rpc).toHaveBeenCalledWith("save_article", {
    p_url: "https://example.com/a",
    p_title: "테스트 글",
    p_author: "박서연",
    p_domain: "example.com",
    p_published: "2026-11-28T00:00:00Z",
    p_markdown: "## 소제목\n\n본문",
  });
  expect(toast.success).toHaveBeenCalledWith("저장했습니다");
  const saved = await screen.findByRole("button", { name: "저장됨" });
  expect(saved).toBeDisabled();
});

test("이미 저장한 글이면 최신 내용으로 갱신했다고 알린다", async () => {
  mockApi();
  rpc.mockResolvedValue({ data: false, error: null });
  const user = await convert();

  await user.click(screen.getByRole("button", { name: "저장" }));

  expect(toast.success).toHaveBeenCalledWith("이미 저장된 글을 최신 내용으로 갱신했습니다");
  expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
});

test("저장하는 동안 버튼이 비활성화되어 중복 요청을 막는다", async () => {
  mockApi();
  let finish: (v: { data: boolean; error: null }) => void = () => {};
  rpc.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  const user = await convert();

  await user.click(screen.getByRole("button", { name: "저장" }));
  const pending = screen.getByRole("button", { name: /저장 중/ });
  expect(pending).toBeDisabled();
  await user.click(pending);
  expect(rpc).toHaveBeenCalledTimes(1);

  finish({ data: true, error: null });
  expect(await screen.findByRole("button", { name: "저장됨" })).toBeInTheDocument();
});

test("저장이 실패하면 오류를 알리고 변환 결과와 저장 버튼은 그대로 남는다", async () => {
  mockApi();
  rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
  const user = await convert();

  await user.click(screen.getByRole("button", { name: "저장" }));

  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("저장하지 못했습니다", expect.anything()));
  expect(screen.getByRole("heading", { level: 2, name: "테스트 글" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
});

test("다른 글을 새로 변환하면 저장 버튼이 다시 저장으로 돌아온다", async () => {
  mockApi();
  rpc.mockResolvedValue({ data: true, error: null });
  const user = await convert();
  await user.click(screen.getByRole("button", { name: "저장" }));
  await screen.findByRole("button", { name: "저장됨" });

  await user.clear(screen.getByLabelText("웹 페이지 URL"));
  await user.type(screen.getByLabelText("웹 페이지 URL"), "https://example.com/b");
  await user.click(screen.getByRole("button", { name: "Convert to Markdown" }));

  expect(await screen.findByRole("button", { name: "저장" })).toBeEnabled();
});

test("비로그인 상태의 저장은 저장하지 않고 로그인 화면으로 가는 링크이며, 로그인 뒤 같은 URL로 복원된다", async () => {
  mockApi();
  await convert("https://example.com/a?x=1&y=2", { signedIn: false });

  const link = screen.getByRole("link", { name: "저장" });
  const login = new URL(link.getAttribute("href")!, "http://localhost");
  expect(login.pathname).toBe("/auth/login");
  const restored = new URL(login.searchParams.get("next")!, "http://localhost");
  expect(restored.pathname).toBe("/");
  expect(restored.searchParams.get("url")).toBe("https://example.com/a?x=1&y=2");
  expect(rpc).not.toHaveBeenCalled();
});

test("복원할 URL이 주어지면 입력창에 채우고 자동으로 변환한다", async () => {
  const fetchMock = mockApi();
  render(<Converter signedIn initialUrl="https://example.com/a?x=1" />);

  expect(await screen.findByRole("heading", { level: 2, name: "테스트 글" })).toBeInTheDocument();
  expect(screen.getByLabelText("웹 페이지 URL")).toHaveValue("https://example.com/a?x=1");
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({
    url: "https://example.com/a?x=1",
  });
  // 복원만으로 저장되지는 않는다.
  expect(rpc).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
});
