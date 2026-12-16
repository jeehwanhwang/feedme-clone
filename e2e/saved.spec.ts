import { expect, test } from "@playwright/test";

test("로그인하지 않고 저장한 글을 열면 로그인 화면으로 가고, 로그인 뒤 돌아올 경로를 담는다", async ({ page }) => {
  await page.goto("/saved");

  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fsaved$/);
  await expect(page.getByRole("button", { name: "로그인" })).toBeVisible();
});

test("로그인하지 않고 저장한 글 상세 주소를 열어도 로그인 화면으로 간다", async ({ page }) => {
  await page.goto("/saved/3f2a0000-0000-4000-8000-000000000000");

  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fsaved%2F3f2a/);
});

test("비로그인 상태의 저장 버튼은 로그인 화면으로 보내고, 복원 주소는 같은 URL을 다시 변환한다", async ({ page }) => {
  const convertBodies: string[] = [];
  await page.route("**/api/convert", (route) => {
    convertBodies.push(route.request().postData() ?? "");
    return route.fulfill({
      json: { title: "테스트 글", author: "박서연", domain: "example.com", published: "", markdown: "## 소제목\n\n본문" },
    });
  });

  await page.goto("/");
  await page.getByLabel("웹 페이지 URL").fill("https://example.com/a?x=1&y=2");
  await page.getByRole("button", { name: "Convert to Markdown" }).click();
  await page.getByRole("link", { name: "저장" }).click();

  await expect(page).toHaveURL(/\/auth\/login\?next=/);
  const next = new URL(page.url()).searchParams.get("next")!;
  expect(new URL(next, "http://localhost").searchParams.get("url")).toBe("https://example.com/a?x=1&y=2");

  // 로그인을 마치면 이 경로로 돌아온다. 복원 화면은 같은 URL을 바로 변환하지만 저장은 하지 않는다.
  await page.goto(next);
  await expect(page.getByRole("heading", { level: 2, name: "테스트 글" })).toBeVisible();
  await expect(page.getByLabel("웹 페이지 URL")).toHaveValue("https://example.com/a?x=1&y=2");
  expect(JSON.parse(convertBodies.at(-1)!)).toEqual({ url: "https://example.com/a?x=1&y=2" });
  await expect(page.getByRole("link", { name: "저장" })).toBeVisible();
});
