import { admin } from "@test/support/e2e/environment.mjs";
import { expect, test } from "@test/support/playwright/fixtures";
import type { Page } from "@playwright/test";

const SAMPLES = 5;

interface ListTarget {
  name: string;
  path: string;
  api: string;
  column: string;
}

const LISTS: readonly ListTarget[] = [
  {
    name: "products",
    path: "/admin/products",
    api: "/api/admin/products",
    column: "가격",
  },
  {
    name: "premium-features",
    path: "/admin/premium-features",
    api: "/api/admin/premium-features",
    column: "추가 비용",
  },
  {
    name: "orders",
    path: "/admin/orders",
    api: "/api/admin/orders",
    column: "금액",
  },
  {
    name: "reviews",
    path: "/admin/reviews",
    api: "/api/admin/reviews",
    column: "평점",
  },
  {
    name: "users",
    path: "/admin/users",
    api: "/api/admin/users",
    column: "이름",
  },
];

type SortWindow = Window & { sortStartedAt?: number };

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

async function timeFirstSort(page: Page, list: ListTarget) {
  // 전체 문서 이동으로 SWR 캐시를 비워, 정렬 결과를 항상 서버에서 새로 받게 한다.
  await page.goto(list.path);
  const table = page.getByRole("table");
  await expect(
    table.getByRole("rowgroup", { name: "목록", exact: true }),
  ).toBeVisible({ timeout: 30_000 });
  await expect(
    table.getByRole("rowgroup", { name: "목록" }),
  ).not.toHaveAttribute("aria-busy", "true");

  const button = table.getByRole("button", { name: `${list.column} 정렬` });
  await button.evaluate((element) => {
    element.addEventListener(
      "click",
      () => {
        (window as SortWindow).sortStartedAt = performance.now();
      },
      { capture: true, once: true },
    );
  });

  const sortResponse = page.waitForResponse((response) => {
    const { pathname, searchParams } = new URL(response.url());
    return pathname === list.api && searchParams.has("sort");
  });
  await button.click();
  expect((await sortResponse).ok()).toBe(true);

  // 응답 뒤 목록 갱신 표시(aria-busy)가 풀리고 두 프레임이 지난 시점을 끝으로 본다.
  // 시드 데이터가 0건인 목록은 aria-busy가 켜지지 않으므로 응답 직후 두 프레임이 끝이다.
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const body = document.querySelector("table")?.tBodies[0];
        if (!body) throw new Error("목록 테이블 본문을 찾지 못했습니다.");

        const finish = () =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              resolve(
                performance.now() - ((window as SortWindow).sortStartedAt ?? 0),
              ),
            ),
          );

        if (body.getAttribute("aria-busy") !== "true") {
          finish();
          return;
        }
        const observer = new MutationObserver(() => {
          if (body.getAttribute("aria-busy") !== "true") {
            observer.disconnect();
            finish();
          }
        });
        observer.observe(body, {
          attributes: true,
          attributeFilter: ["aria-busy"],
        });
      }),
  );
}

test("관리자 목록 5개의 첫 정렬 결과 표시 시간을 측정한다", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(600_000);

  await page.goto("/login");
  await page.getByLabel("이메일").fill(admin.email);
  await page.getByLabel("비밀번호").fill(admin.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });

  const results = [];
  for (const list of LISTS) {
    await timeFirstSort(page, list); // 개발 서버의 라우트·API 컴파일 워밍업
    const samples: number[] = [];
    for (let index = 0; index < SAMPLES; index += 1) {
      samples.push(await timeFirstSort(page, list));
    }
    const medianMs = median(samples);
    results.push({ ...list, samples, medianMs });
    console.log(
      `${list.name} ${list.column} 정렬 중앙값: ${medianMs.toFixed(1)}ms`,
    );
  }

  await testInfo.attach("admin-lists-sort.json", {
    body: JSON.stringify(
      {
        environment: "로컬 Next.js 개발 서버와 E2E MongoDB",
        chromium: browser.version(),
        metric:
          "정렬 헤더 클릭부터 정렬 API 응답 후 목록 갱신 표시가 풀리고 두 프레임이 지날 때까지의 시간",
        results,
      },
      null,
      2,
    ),
    contentType: "application/json",
  });
});
