import { admin } from "@test/support/e2e/environment.mjs";
import { expect, test } from "@test/support/playwright/fixtures";
import type { Locator, Page } from "@playwright/test";

const SAMPLES = 10;
const EXPENSIVE_PRODUCT = "E2E 기존 이미지 상품";
const CHEAP_PRODUCT = "E2E 결제 상품";

function median(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle];
  const lower = sorted[Math.floor((sorted.length - 1) / 2)];
  if (upper === undefined || lower === undefined) {
    throw new Error("중앙값을 계산할 측정값이 없습니다.");
  }
  return (lower + upper) / 2;
}

async function timeAscendingSort(button: Locator, firstRow: Locator) {
  const measurement = await button.evaluateHandle((element, product) => {
    const body = element.closest("table")?.tBodies[0];
    if (!body) throw new Error("상품 테이블 본문을 찾지 못했습니다.");

    const elapsed = new Promise<number>((resolve) => {
      element.addEventListener(
        "click",
        () => {
          const startedAt = performance.now();
          const observer = new MutationObserver(() => {
            const firstRow = body.rows[0];
            const sort = new URLSearchParams(location.search);
            if (
              sort.get("sort") === "price" &&
              sort.get("direction") === "asc" &&
              firstRow?.textContent?.includes(product)
            ) {
              observer.disconnect();
              resolve(performance.now() - startedAt);
            }
          });
          observer.observe(body, {
            childList: true,
            subtree: true,
            characterData: true,
          });
        },
        { capture: true, once: true },
      );
    });

    return { elapsed };
  }, CHEAP_PRODUCT);

  try {
    await button.click();
    await expect(firstRow).toContainText(CHEAP_PRODUCT);
    return await measurement.evaluate(({ elapsed }) => elapsed);
  } finally {
    await measurement.dispose();
  }
}

async function measurePair(page: Page) {
  // 전체 문서 이동으로 탭의 SWR 캐시를 새로 만들고 내림차순 데이터만 먼저 불러온다.
  await page.goto("/admin/products?sort=price&direction=desc");
  const table = page.getByRole("table");
  const button = table.getByRole("button", { name: "가격 정렬" });
  const body = table.getByRole("rowgroup", { name: "목록", exact: true });
  const firstRow = body.getByRole("row").first();
  // 최초 조회에는 개발 서버의 API 컴파일 시간이 포함될 수 있다.
  await expect(firstRow).toContainText(EXPENSIVE_PRODUCT, { timeout: 30_000 });
  await expect(body).not.toHaveAttribute("aria-busy", "true");

  const firstAscendingResponse = page.waitForResponse((response) => {
    const { pathname, searchParams } = new URL(response.url());
    return (
      pathname === "/api/admin/products" &&
      searchParams.get("sort") === "price" &&
      searchParams.get("direction") === "asc"
    );
  });
  const [cacheMiss, response] = await Promise.all([
    timeAscendingSort(button, firstRow),
    firstAscendingResponse,
  ]);
  expect(response.ok()).toBe(true);

  await button.click(); // 정렬 해제
  await expect(page).toHaveURL((url) => !url.searchParams.has("sort"));
  await button.click(); // 가격 내림차순
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("direction") === "desc",
  );
  await expect(firstRow).toContainText(EXPENSIVE_PRODUCT);
  await expect(body).not.toHaveAttribute("aria-busy", "true");
  const cacheHit = await timeAscendingSort(button, firstRow);

  return { cacheMiss, cacheHit };
}

test("관리자 상품 목록의 가격 정렬 결과 표시 시간을 비교한다", async ({
  page,
  browser,
}, testInfo) => {
  await page.goto("/login");
  await page.getByLabel("이메일").fill(admin.email);
  await page.getByLabel("비밀번호").fill(admin.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });

  await measurePair(page); // 개발 서버와 브라우저 워밍업
  const samples: Awaited<ReturnType<typeof measurePair>>[] = [];
  for (let index = 0; index < SAMPLES; index += 1) {
    samples.push(await measurePair(page));
  }

  const cacheMissMs = median(samples.map((sample) => sample.cacheMiss));
  const cacheHitMs = median(samples.map((sample) => sample.cacheHit));
  const report = {
    environment: "로컬 Next.js 개발 서버와 E2E MongoDB",
    chromium: browser.version(),
    metric:
      "가격 정렬 클릭부터 오름차순 첫 상품 행이 DOM에 반영되기까지의 시간",
    samples,
    medianMs: { cacheMiss: cacheMissMs, cacheHit: cacheHitMs },
  };
  await testInfo.attach("admin-products-cache.json", {
    body: JSON.stringify(report, null, 2),
    contentType: "application/json",
  });
  console.log(
    `상품 목록 가격 정렬 ${SAMPLES}쌍 중앙값: 캐시 미스 ${cacheMissMs.toFixed(1)}ms, 캐시 히트 ${cacheHitMs.toFixed(1)}ms (차이 ${(cacheMissMs - cacheHitMs).toFixed(1)}ms)`,
  );
});
