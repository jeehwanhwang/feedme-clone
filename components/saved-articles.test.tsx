import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { DeleteArticleButton } from "@/components/delete-article-button";
import { SavedArticleList } from "@/components/saved-article-list";
import { SavedArticleView } from "@/components/saved-article-view";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
const refresh = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, replace }) }));
const eq = vi.fn();
const del = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ delete: del }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ from }) }));
import { toast } from "sonner";

beforeEach(() => {
  [refresh, replace, eq, del, from].forEach((m) => m.mockClear());
  eq.mockResolvedValue({ error: null });
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.success).mockClear();
});

const articles = [
  { id: "id-new", title: "새로 저장한 글", author: "박서연", domain: "example.com", saved_at: "2026-12-15T16:30:00Z" },
  { id: "id-old", title: "예전 글", author: "", domain: "blog.test", saved_at: "2026-11-02T03:00:00Z" },
];

test("목록은 받은 순서대로 제목, 작성자·도메인, 저장 날짜(한국 시간)를 보여 주고 상세로 연결한다", () => {
  render(<SavedArticleList articles={articles} />);

  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(2);
  const first = within(items[0]);
  expect(first.getByRole("link", { name: "새로 저장한 글" })).toHaveAttribute("href", "/saved/id-new");
  expect(first.getByText("박서연")).toBeInTheDocument();
  expect(first.getByText("example.com")).toBeInTheDocument();
  // UTC 12월 15일 16:30은 한국 시간으로 12월 16일이다.
  expect(first.getByText("2026년 12월 16일")).toBeInTheDocument();

  const second = within(items[1]);
  expect(second.getByRole("link", { name: "예전 글" })).toHaveAttribute("href", "/saved/id-old");
  expect(second.getByText("blog.test")).toBeInTheDocument();
  expect(second.getByText("2026년 11월 2일")).toBeInTheDocument();
});

test("저장한 글이 없으면 빈 상태와 변환 화면으로 가는 링크를 보여 준다", () => {
  render(<SavedArticleList articles={[]} />);

  expect(screen.getByText("저장한 글이 없습니다")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "페이지 변환하러 가기" })).toHaveAttribute("href", "/");
});

test("삭제는 확인을 거쳐야 하고, 취소하면 아무것도 지우지 않는다", async () => {
  const user = userEvent.setup();
  render(<DeleteArticleButton id="id-1" title="지울 글" />);

  await user.click(screen.getByRole("button", { name: "삭제: 지울 글" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(within(dialog).getByText(/복구할 수 없습니다/)).toBeInTheDocument();
  await user.click(within(dialog).getByRole("button", { name: "취소" }));

  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(from).not.toHaveBeenCalled();
});

test("삭제를 확인하면 그 글의 행만 지우고 목록을 새로 받아 온다", async () => {
  const user = userEvent.setup();
  render(<DeleteArticleButton id="id-1" title="지울 글" />);

  await user.click(screen.getByRole("button", { name: "삭제: 지울 글" }));
  await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "삭제" }));

  await waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(from).toHaveBeenCalledWith("saved_articles");
  expect(eq).toHaveBeenCalledWith("id", "id-1");
  expect(replace).not.toHaveBeenCalled();
  expect(toast.success).toHaveBeenCalledWith("삭제했습니다");
});

test("상세에서 삭제하면 지정한 목록 화면으로 이동한다", async () => {
  const user = userEvent.setup();
  render(<DeleteArticleButton id="id-1" title="지울 글" redirectTo="/saved" />);

  await user.click(screen.getByRole("button", { name: "삭제: 지울 글" }));
  await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "삭제" }));

  await waitFor(() => expect(replace).toHaveBeenCalledWith("/saved"));
});

test("삭제가 실패하면 오류를 알리고 이동하지 않는다", async () => {
  eq.mockResolvedValue({ error: { message: "boom" } });
  const user = userEvent.setup();
  render(<DeleteArticleButton id="id-1" title="지울 글" redirectTo="/saved" />);

  await user.click(screen.getByRole("button", { name: "삭제: 지울 글" }));
  await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "삭제" }));

  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("삭제하지 못했습니다", expect.anything()));
  expect(replace).not.toHaveBeenCalled();
  expect(refresh).not.toHaveBeenCalled();
});

const saved = {
  id: "id-1",
  url: "https://example.com/a?x=1",
  title: "저장한 글",
  author: "박서연",
  domain: "example.com",
  published: "2026-11-28T00:00:00Z",
  markdown: "## 소제목\n\n저장해 둔 본문",
  saved_at: "2026-12-15T16:30:00Z",
};

test("상세는 저장해 둔 본문과 메타, 원본 링크, 저장 날짜, 내보내기 도구를 보여 준다", () => {
  render(<SavedArticleView article={saved} />);

  expect(screen.getByRole("heading", { level: 2, name: "저장한 글" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 2, name: "소제목" })).toBeInTheDocument();
  expect(screen.getByText("저장해 둔 본문")).toBeInTheDocument();
  expect(screen.getByText("박서연")).toBeInTheDocument();
  expect(screen.getByText("2026년 11월 28일")).toBeInTheDocument();
  expect(screen.getByText("2026년 12월 16일에 저장")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /원본 보기/ })).toHaveAttribute("href", "https://example.com/a?x=1");
  expect(screen.getByRole("toolbar", { name: "내보내기" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /ChatGPT로 열기/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "삭제: 저장한 글" })).toBeInTheDocument();
  // 저장한 글 화면에는 다시 저장하는 버튼이 없다.
  expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
});

test("상세에서도 프롬프트를 골라 복사하면 변환 직후와 같은 형식으로 복사된다", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  render(<SavedArticleView article={saved} />);

  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: "복사하기" }));

  expect(writeText).toHaveBeenCalledWith("요약해줘\n\n## 소제목\n\n저장해 둔 본문");
});
