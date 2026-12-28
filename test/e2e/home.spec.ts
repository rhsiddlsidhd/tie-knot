import type { Page } from "@playwright/test";

import { expect, test } from "@test/support/playwright/fixtures";

const SAMPLE_INTERVAL_MS = 200;

const getFirstCategoryLink = (page: Page) =>
  page
    .getByRole("region", { name: "카테고리 둘러보기" })
    .getByRole("link")
    .first();

// 짧은 간격으로 위치를 두 번 재어 그사이 움직였는지 확인한다.
const isCategoryMoving = async (page: Page) => {
  const link = getFirstCategoryLink(page);
  const before = await link.boundingBox();
  await page.waitForTimeout(SAMPLE_INTERVAL_MS);
  const after = await link.boundingBox();

  return before?.x !== after?.x;
};

test.describe("홈", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // 카테고리가 흐르기 시작하면 캐러셀이 동작할 준비를 마친 것이다.
    await expect.poll(() => isCategoryMoving(page)).toBe(true);
  });

  test("배너 위치 표시 버튼을 누르면 해당 배너로 이동한다", async ({
    page,
  }) => {
    const banner = page.getByRole("heading", {
      name: /먼저 써본 예비부부의 후기/,
    });
    const button = page.getByRole("button", { name: "실사용 후기 보기" });
    await expect(banner).not.toBeInViewport();

    await button.click();

    // 자동 넘김(5초 간격)으로 도착한 경우와 구별하도록 짧게 기다린다.
    await expect(banner).toBeInViewport({ timeout: 2_000 });
    await expect(button).toHaveAttribute("aria-current", "true");
  });

  test("카테고리 링크에 포커스가 가면 흐름을 멈춘다", async ({ page }) => {
    await getFirstCategoryLink(page).focus();

    await expect.poll(() => isCategoryMoving(page)).toBe(false);
  });
});
