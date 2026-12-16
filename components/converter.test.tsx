import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Converter } from "@/components/converter";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
import { toast } from "sonner";

const result = {
  title: "테스트 글",
  author: "박서연",
  domain: "example.com",
  published: "2026-11-28T00:00:00Z",
  markdown: "## 소제목\n\n본문 [링크](https://example.com)\n\n- 하나\n- 둘",
};

let writeText: ReturnType<typeof vi.fn>;
let open: ReturnType<typeof vi.fn>;

function mockApi(body: unknown, status = 200) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
}

/** user-event는 setup() 때 navigator.clipboard를 자체 스텁으로 바꾸므로, 그 뒤에 우리 mock을 건다. */
function setupUser() {
  const user = userEvent.setup();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  return user;
}

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  open = vi.fn();
  vi.stubGlobal("open", open);
  vi.mocked(toast).mockClear();
});
afterEach(() => vi.unstubAllGlobals());

async function convertWith(url = "https://example.com/a") {
  const user = setupUser();
  render(<Converter />);
  await user.type(screen.getByLabelText("웹 페이지 URL"), url);
  await user.click(screen.getByRole("button", { name: "Convert to Markdown" }));
  await screen.findByRole("heading", { level: 2, name: "테스트 글" });
  return user;
}

test("처음에는 빈 상태 안내와 예시 버튼이 보인다", () => {
  render(<Converter />);
  expect(screen.getByText("변환할 페이지 주소를 붙여넣으세요")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "예시: 위키백과 문서" })).toBeInTheDocument();
});

test("변환하면 제목·저자와 Markdown 렌더링 결과가 보인다", async () => {
  mockApi(result);
  await convertWith();
  expect(screen.getByText("박서연")).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 2, name: "소제목" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "링크" })).toHaveAttribute("href", "https://example.com");
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

test("저자가 없으면 저자 줄 없이 도메인만 보인다", async () => {
  mockApi({ ...result, author: "" });
  await convertWith();
  expect(screen.queryByText("박서연")).not.toBeInTheDocument();
  expect(screen.getByText("example.com")).toBeInTheDocument();
});

test("http(s)가 아닌 주소는 서버를 부르지 않고 안내한다", async () => {
  const user = setupUser();
  mockApi(result);
  render(<Converter />);
  await user.type(screen.getByLabelText("웹 페이지 URL"), "그냥 글자");
  await user.click(screen.getByRole("button", { name: "Convert to Markdown" }));
  expect(screen.getByText(/http:\/\/ 또는 https:\/\/로 시작하는 주소/)).toBeInTheDocument();
  expect(fetch).not.toHaveBeenCalled();
});

test.each([
  [{ error: "fetch_failed" }, 502, "페이지를 가져오지 못했습니다"],
  [{ error: "extract_failed" }, 422, "본문을 찾지 못했습니다"],
])("서버 오류 %j 는 한국어 안내와 다시 시도 버튼을 보여 준다", async (body, status, title) => {
  const user = setupUser();
  mockApi(body, status);
  render(<Converter />);
  await user.type(screen.getByLabelText("웹 페이지 URL"), "https://example.com");
  await user.click(screen.getByRole("button", { name: "Convert to Markdown" }));
  expect(await screen.findByText(title)).toBeInTheDocument();
  mockApi(result);
  await user.click(screen.getByRole("button", { name: "다시 시도" }));
  expect(await screen.findByRole("heading", { level: 2, name: "테스트 글" })).toBeInTheDocument();
});

test("변환하는 동안 버튼이 Converting…으로 바뀌고 비활성화된다", async () => {
  const user = setupUser();
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  render(<Converter />);
  await user.type(screen.getByLabelText("웹 페이지 URL"), "https://example.com");
  await user.click(screen.getByRole("button", { name: "Convert to Markdown" }));
  expect(screen.getByRole("button", { name: "Converting…" })).toBeDisabled();
});

test("지우기는 URL·결과·직접 입력 프롬프트를 모두 비운다", async () => {
  mockApi(result);
  const user = await convertWith();
  await user.click(screen.getByRole("button", { name: "직접 입력" }));
  await user.type(screen.getByLabelText("직접 입력한 프롬프트"), "핵심만");
  await user.click(screen.getByRole("button", { name: "지우기" }));
  expect(screen.getByLabelText("웹 페이지 URL")).toHaveValue("");
  expect(screen.queryByRole("heading", { level: 2, name: "테스트 글" })).not.toBeInTheDocument();
  expect(screen.getByText("변환할 페이지 주소를 붙여넣으세요")).toBeInTheDocument();

  mockApi(result);
  await user.type(screen.getByLabelText("웹 페이지 URL"), "https://example.com");
  await user.click(screen.getByRole("button", { name: "Convert to Markdown" }));
  await screen.findByRole("heading", { level: 2, name: "테스트 글" });
  expect(screen.queryByLabelText("직접 입력한 프롬프트")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "직접 입력" })).toHaveAttribute("aria-pressed", "false");
});

test("복사하기는 프롬프트와 본문 사이에 빈 줄을 두고, 프롬프트가 없으면 본문만 복사한다", async () => {
  mockApi(result);
  const user = await convertWith();
  await user.click(screen.getByRole("button", { name: "복사하기" }));
  expect(writeText).toHaveBeenLastCalledWith(result.markdown);

  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "복사하기" }));
  expect(writeText).toHaveBeenLastCalledWith(`요약해줘\n\n${result.markdown}`);

  // 같은 프리셋을 다시 누르면 해제된다
  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "복사하기" }));
  expect(writeText).toHaveBeenLastCalledWith(result.markdown);
});

test("프리셋을 고르면 직접 입력창이 숨겨지고, 직접 입력을 고르면 나타난다", async () => {
  mockApi(result);
  const user = await convertWith();
  await user.click(screen.getByRole("button", { name: "직접 입력" }));
  expect(screen.getByLabelText("직접 입력한 프롬프트")).toBeInTheDocument();
  await user.type(screen.getByLabelText("직접 입력한 프롬프트"), "핵심만");
  await user.click(screen.getByRole("button", { name: "복사하기" }));
  expect(writeText).toHaveBeenLastCalledWith(`핵심만\n\n${result.markdown}`);
  await user.click(screen.getByRole("button", { name: "쉽게 설명해줘" }));
  expect(screen.queryByLabelText("직접 입력한 프롬프트")).not.toBeInTheDocument();
});

test("클립보드 쓰기가 막히면 복사 실패를 알린다", async () => {
  mockApi(result);
  const user = await convertWith();
  writeText.mockRejectedValue(new Error("denied"));
  await user.click(screen.getByRole("button", { name: "복사하기" }));
  expect(toast.error).toHaveBeenCalledWith("클립보드에 복사하지 못했습니다", expect.anything());
});

test(".md 다운로드는 프롬프트 없이 Markdown만 담은 파일을 만든다", async () => {
  mockApi(result);
  const user = await convertWith();
  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  let blob: Blob | undefined;
  URL.createObjectURL = vi.fn((b: Blob) => ((blob = b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    expect(this.download).toBe("테스트-글.md");
  });
  await user.click(screen.getByRole("button", { name: ".md 다운로드" }));
  expect(click).toHaveBeenCalled();
  expect(await blob!.text()).toBe(result.markdown);
  click.mockRestore();
});

test("짧은 본문은 링크에 프롬프트와 본문을 담아 새 탭으로 연다", async () => {
  mockApi(result);
  const user = await convertWith();
  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  const url = open.mock.calls[0][0] as string;
  expect(url.startsWith("https://claude.ai/new?q=")).toBe(true);
  expect(decodeURIComponent(url.split("?q=")[1])).toBe(`요약해줘\n\n${result.markdown}`);
  expect(writeText).not.toHaveBeenCalled();
});

test("긴 본문은 전체를 클립보드에 복사하고 빈 새 채팅을 열며 붙여넣기를 안내한다", async () => {
  const long = { ...result, markdown: "긴 본문입니다. ".repeat(1500) };
  mockApi(long);
  const user = await convertWith();
  await user.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));
  expect(open.mock.calls[0][0]).toBe("https://chatgpt.com/");
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(long.markdown));
  expect(toast).toHaveBeenCalledWith("본문이 길어 클립보드에 복사했습니다", expect.anything());
});

test("긴 본문은 클립보드 복사가 끝난 뒤에 새 채팅을 연다", async () => {
  const long = { ...result, markdown: "긴 본문입니다. ".repeat(1500) };
  mockApi(long);
  const user = await convertWith();
  let copied = false;
  writeText.mockImplementation(async () => { copied = true; });
  open.mockImplementation(() => expect(copied).toBe(true));
  await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  await waitFor(() => expect(open).toHaveBeenCalledWith("https://claude.ai/new", "_blank", "noopener,noreferrer"));
});
