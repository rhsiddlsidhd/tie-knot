import type { Page } from "@playwright/test";

import { expect, test } from "@test/support/playwright/fixtures";

const SAMPLE_INTERVAL_MS = 200;
// 배너(5초)와 공지 띠(4초)가 모두 한 번 넘어갈 시간이다.
const AUTOPLAY_SKIP_MS = 5_000;
// 시간을 건너뛴 뒤에는 시계가 실제 속도로 흐른다. 공지 문구가 바뀌는 효과(0.8초)가 끝나길 기다린다.
const TRANSITION_SETTLE_MS = 1_500;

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

const openHomeWithClock = async (page: Page) => {
  await page.clock.install();
  await page.goto("/");
};

const skipAutoplayInterval = async (page: Page) => {
  await page.clock.fastForward(AUTOPLAY_SKIP_MS);
  await page.waitForTimeout(TRANSITION_SETTLE_MS);
};

// 점을 눌러 배너가 이동하면 캐러셀이 준비를 마치고 자동 넘김 설정도 읽은 것이다.
const selectReviewBanner = async (page: Page) => {
  const button = page.getByRole("button", { name: "실사용 후기 보기" });

  await expect(async () => {
    await button.click();
    await expect(button).toHaveAttribute("aria-current", "true", {
      timeout: 500,
    });
  }).toPass();
  await expect(
    page.getByRole("heading", { name: /먼저 써본 예비부부의 후기/ }),
  ).toBeInViewport();

  return button;
};

// 가짜 시계에서는 공지 문구가 바뀌는 효과가 끝나지 않아 공지는 실제 시간으로 확인한다.
const FIRST_ANNOUNCEMENT = /오픈 기념, 모바일 청첩장 전 상품/;
const SECOND_ANNOUNCEMENT = /먼저 써본 예비부부들의 생생한 후기/;
// 4초마다 넘어가므로 두 번째 공지가 보여야 할 시간이다.
const ANNOUNCEMENT_WAIT_MS = 6_000;

test.describe("홈의 자동 넘김", () => {
  test("시간이 지나면 다음 배너로 넘어간다", async ({ page }) => {
    await openHomeWithClock(page);
    const button = await selectReviewBanner(page);

    await skipAutoplayInterval(page);

    await expect(button).toHaveAttribute("aria-current", "false");
  });

  test("시간이 지나면 다음 공지로 넘어간다", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(FIRST_ANNOUNCEMENT)).toBeVisible();

    await expect(page.getByText(SECOND_ANNOUNCEMENT)).toBeVisible();
  });

  test.describe("동작 줄이기 설정", () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
    });

    test("점을 누르면 배너가 이동하고 시간이 지나도 머문다", async ({
      page,
    }) => {
      await openHomeWithClock(page);
      const button = await selectReviewBanner(page);

      await skipAutoplayInterval(page);

      await expect(button).toHaveAttribute("aria-current", "true");
    });

    test("점을 누르면 미끄러지지 않고 바로 바뀐다", async ({ page }) => {
      await page.goto("/");
      await selectReviewBanner(page);
      const reviewHeading = page.getByRole("heading", {
        name: /먼저 써본 예비부부의 후기/,
      });

      const headingPositions = reviewHeading.evaluate(async (heading) => {
        const positions = new Set<number>();
        const deadline = performance.now() + 1_000;
        while (performance.now() < deadline) {
          positions.add(Math.round(heading.getBoundingClientRect().x));
          await new Promise(requestAnimationFrame);
        }
        return [...positions];
      });
      await page
        .getByRole("button", { name: / 보기$/ })
        .first()
        .click();

      // 누르기 전과 후의 위치만 있고 중간 위치가 없다.
      expect(await headingPositions).toHaveLength(2);
    });

    test("시간이 지나도 첫 공지를 유지한다", async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(ANNOUNCEMENT_WAIT_MS);

      await expect(page.getByText(FIRST_ANNOUNCEMENT)).toBeVisible();
      await expect(page.getByText(SECOND_ANNOUNCEMENT)).toHaveCount(0);
    });
  });
});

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
