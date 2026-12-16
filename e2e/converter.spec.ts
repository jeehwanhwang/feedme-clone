import { expect, test } from "@playwright/test";

test("홈 화면에 변환 입력창과 빈 상태 안내가 보인다", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/URL을 Markdown으로/);
  await expect(page.getByLabel("웹 페이지 URL")).toBeVisible();
  await expect(page.getByRole("button", { name: "Convert to Markdown" })).toBeVisible();
  await expect(page.getByText("변환할 페이지 주소를 붙여넣으세요")).toBeVisible();
});

test("잘못된 주소를 넣으면 안내가 나오고, 고치면 사라진다", async ({ page }) => {
  await page.goto("/");

  await page.getByLabel("웹 페이지 URL").fill("그냥 글자");
  await page.getByRole("button", { name: "Convert to Markdown" }).click();
  await expect(page.getByText(/http:\/\/ 또는 https:\/\/로 시작하는 주소/)).toBeVisible();

  await page.getByLabel("웹 페이지 URL").fill("https://example.com");
  await expect(page.getByText(/http:\/\/ 또는 https:\/\/로 시작하는 주소/)).toBeHidden();
});

test("변환 API가 응답을 주면 결과 화면에 내보내기 툴바가 보인다", async ({ page }) => {
  await page.route("**/api/convert", (route) =>
    route.fulfill({
      json: { title: "테스트 글", author: "박서연", domain: "example.com", published: "", markdown: "## 소제목\n\n본문" },
    }),
  );
  await page.goto("/");
  await page.getByLabel("웹 페이지 URL").fill("https://example.com/a");
  await page.getByRole("button", { name: "Convert to Markdown" }).click();

  await expect(page.getByRole("heading", { level: 2, name: "테스트 글" })).toBeVisible();
  await expect(page.getByRole("toolbar", { name: "내보내기" })).toBeVisible();
  await expect(page.getByRole("button", { name: /ChatGPT로 열기/ })).toBeVisible();
});
