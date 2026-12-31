import type { Page } from "@playwright/test";
import { SignJWT } from "jose";

import {
  admin,
  buyer,
  buyerPasswordResetTokenId,
  checkoutProductId,
  entryJwtSecret,
  PORTONE_PORT,
} from "@test/support/e2e/environment.mjs";
import { expect, test } from "@test/support/playwright/fixtures";

async function loginAsAdmin(page: Page) {
  await page.goto("/login");
  await page.getByLabel("이메일").fill(admin.email);
  await page.getByLabel("비밀번호").fill(admin.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
}

test("관리자 홈에 접속하면 같은 주소에서 대시보드를 표시한다", async ({
  page,
}) => {
  await loginAsAdmin(page);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByText(/관리자 대시보드에 오신 것을 환영합니다/),
  ).toBeVisible();
});

test("이전 대시보드 주소에 접속하면 관리자 홈으로 이동한다", async ({
  page,
}) => {
  await loginAsAdmin(page);

  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByText(/관리자 대시보드에 오신 것을 환영합니다/),
  ).toBeVisible();
});

test("없앤 관리자 설정 주소는 관리자에게도 404로 응답한다", async ({
  page,
}) => {
  await loginAsAdmin(page);

  const response = await page.goto("/admin/settings");

  expect(response?.status()).toBe(404);
});

async function loginAsUser(page: Page) {
  await page.goto("/login");
  await page.getByLabel("이메일").fill(buyer.email);
  await page.getByLabel("비밀번호").fill(buyer.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
}

// 로그인 상태 조회는 화면이 조작을 받을 준비를 마친 뒤에 나간다.
function waitForSession(page: Page) {
  return page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/api/auth/me",
  );
}

async function fillProductUntilThumbnail(
  page: Page,
  title: string,
  options: { category?: string; subCategory: string; productType: string },
) {
  await page.getByLabel("상품명", { exact: true }).fill(title);
  await page
    .getByLabel("상품 설명", { exact: true })
    .fill("E2E에서 검증하는 충분히 긴 상품 설명입니다.");

  if (options.category) {
    await selectOption(page, "category", options.category);
  }
  await selectOption(page, "subCategory", options.subCategory);
  await selectOption(page, "productType", options.productType);
  await page.getByRole("button", { name: "다음: 가격 정보" }).click();
  await page.getByLabel("기본 가격", { exact: true }).fill("10000");
  await page.getByRole("button", { name: "다음: 노출 설정" }).click();
  await page.getByRole("button", { name: "다음: 썸네일 이미지" }).click();

  await page.locator("#thumbnail-input").click();
  await expect(page.locator('input[name="thumbnail"]')).not.toHaveValue("");
}

async function selectOption(page: Page, triggerId: string, option: string) {
  await page.locator(`#${triggerId}`).click();
  await page.getByRole("option", { name: option }).click();
}

test("로그인 페이지의 실제 브라우저 계약", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: /로그인/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /로그인/ })).toBeVisible();
});

// 비밀번호 찾기 메일의 링크와 같은 형식의 토큰을 메일을 보내지 않고 만든다.
function signPasswordResetToken(email: string) {
  return new SignJWT({ id: email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .setJti(buyerPasswordResetTokenId)
    .sign(new TextEncoder().encode(entryJwtSecret));
}

test("메일 링크에서 비밀번호를 바꾸면 새 비밀번호로 로그인된다", async ({
  page,
}) => {
  const newPassword = "New-e2e2!";
  const token = await signPasswordResetToken(buyer.email);

  await page.goto(`/change-password?t=${encodeURIComponent(token)}`);
  await page.getByLabel("비밀번호", { exact: true }).fill(newPassword);
  await page.getByLabel("비밀번호 확인").fill(newPassword);
  await page.getByRole("button", { name: /비밀번호 변경/ }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 20_000 });

  await page.getByLabel("이메일").fill(buyer.email);
  await page.getByLabel("비밀번호").fill(newPassword);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
});

for (const { path, inputNames } of [
  { path: "/login", inputNames: ["password"] },
  {
    path: "/change-password?t=x",
    inputNames: ["password", "confirmPassword"],
  },
]) {
  test(`${path}의 HTML에는 JavaScript 없이도 비밀번호 입력이 있다`, async ({
    request,
  }) => {
    const response = await request.get(path, { maxRedirects: 0 });

    expect(response.status()).toBe(200);
    const html = await response.text();
    for (const name of inputNames) {
      expect(html).toMatch(new RegExp(`<input[^>]*name="${name}"`));
    }
  });
}

test("틀린 비밀번호로 로그인하면 오류 토스트가 보인다", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("이메일").fill(buyer.email);
  await page.getByLabel("비밀번호").fill("Wrong-e2e1!");
  await page.getByRole("button", { name: "로그인" }).click();

  await expect(
    page
      .getByRole("region", { name: /^Notifications/ })
      .getByText("이메일 또는 비밀번호가 일치하지 않습니다.", { exact: true }),
  ).toBeVisible();
});

test("비인증 관리자는 상품 등록 화면을 볼 수 없다", async ({ page }) => {
  await page.goto("/admin/products/new");
  await expect(page).toHaveURL(/\/login/);
});

test("사용자 메뉴에서 프로필과 주문으로 이동해도 화면이 viewport를 벗어나지 않는다", async ({
  page,
}) => {
  await loginAsUser(page);

  for (const target of [
    { menuName: "프로필", path: /\/my-profile$/, heading: "프로필 관리" },
    { menuName: "주문 정보", path: /\/my-orders$/, heading: "주문 목록" },
  ]) {
    await page.goto("/");
    await page.getByRole("button", { name: "사용자 메뉴" }).click();
    await page.getByRole("menuitem", { name: target.menuName }).click();
    await expect(page).toHaveURL(target.path);
    await expect(
      page.getByRole("heading", { name: target.heading }),
    ).toBeVisible();

    const layout = await page.evaluate(() => {
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
      };
    });

    expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth);
  }
});

test("390px 화면에서 서랍으로 로그인하고 로그아웃한다", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole("dialog", { name: "메뉴" });
  const openMenu = () =>
    page.getByRole("button", { name: "메뉴 열기" }).click();

  await Promise.all([waitForSession(page), page.goto("/")]);
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "상품 검색" })).toBeHidden();
  await expect(header.getByRole("link", { name: "로그인" })).toBeHidden();

  await openMenu();
  await expect(menu.getByRole("link", { name: "상품 검색" })).toBeVisible();
  expect(await menu.boundingBox()).toMatchObject({ y: 0, height: 844 });
  await menu.getByRole("link", { name: "로그인" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByLabel("이메일").fill(buyer.email);
  await page.getByLabel("비밀번호").fill(buyer.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });

  await openMenu();
  await expect(menu.getByRole("link", { name: "주문 정보" })).toBeVisible();
  await Promise.all([
    waitForSession(page),
    menu.getByRole("button", { name: "로그아웃" }).click(),
  ]);

  await expect(page).toHaveURL(/\/$/);
  await openMenu();
  await expect(menu.getByRole("link", { name: "로그인" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "로그아웃" })).toHaveCount(0);
});

test("ADMIN은 상세 이미지 없이 invitation 상품을 실제 DB에 등록한다", async ({
  page,
}) => {
  await loginAsAdmin(page);
  await page.goto("/admin/products/new");
  await fillProductUntilThumbnail(page, "E2E 초대장", {
    subCategory: "모바일 청첩장",
    productType: "디지털 상품",
  });
  await page.getByRole("button", { name: "다음: 미리보기 이미지" }).click();
  await page.getByRole("button", { name: "다음: 상세 이미지" }).click();
  await page.getByRole("button", { name: "다음: 구매 수량" }).click();

  await page.getByRole("button", { name: "상품 등록" }).click();

  await expect(page).toHaveURL(/\/admin\/products$/);
  await expect(page.getByText("E2E 초대장")).toBeVisible();
});

test("물리 상품은 상세 이미지 없이 등록이 차단된다", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/products/new");
  await fillProductUntilThumbnail(page, "E2E 캔들", {
    category: "답례품",
    subCategory: "캔들",
    productType: "실물 상품",
  });

  await page.getByRole("button", { name: "다음: 상세 이미지" }).click();
  await page.getByRole("button", { name: "다음: 구매 수량" }).click();
  await expect(
    page.getByText("상세 이미지를 1장 이상 등록해주세요."),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/products\/new/);
});

test("ADMIN은 상세 이미지를 포함한 물리 상품을 실제 DB에 등록한다", async ({
  page,
}) => {
  await loginAsAdmin(page);
  await page.goto("/admin/products/new");
  await fillProductUntilThumbnail(page, "E2E 캔들 이미지", {
    category: "답례품",
    subCategory: "캔들",
    productType: "실물 상품",
  });
  await page.getByRole("button", { name: "다음: 상세 이미지" }).click();

  await page.locator("#images-upload").click();
  await expect(page.getByRole("img", { name: /^Preview / })).toBeVisible();
  await expect(page.locator('input[name="images"]')).toHaveCount(1);
  await page.getByRole("button", { name: "다음: 구매 수량" }).click();
  await page.getByRole("button", { name: "상품 등록" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await expect(page.getByText("E2E 캔들 이미지")).toBeVisible();
});

test("기존 상세 이미지와 thumbnail을 유지한 채 상품명을 수정한다", async ({
  page,
}) => {
  await loginAsAdmin(page);
  await page.goto("/admin/products");
  const row = page.getByRole("row").filter({ hasText: "E2E 기존 이미지 상품" });
  await row.getByRole("link", { name: "E2E 기존 이미지 상품" }).click();
  await expect(page).toHaveURL(/\/admin\/products\/[^/]+\/edit$/);
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "상품 수정" }) });
  await form
    .getByLabel("상품명", { exact: true })
    .fill("E2E 기존 이미지 유지 완료");
  await expect(form.locator('input[name="images"]')).toHaveValue(
    "https://res.cloudinary.com/e2e/image/upload/existing-detail.png",
  );
  await expect(form.locator('input[name="thumbnail"]')).toHaveValue(
    "https://res.cloudinary.com/e2e/image/upload/existing-thumbnail.png",
  );
  await form.getByRole("button", { name: "상품 수정" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/, { timeout: 20_000 });
  await expect(page.getByText("E2E 기존 이미지 유지 완료")).toBeVisible();
});

test("조건이 있는 상품 목록 주소를 새로고침하면 오류 없이 조건에 맞는 목록을 보여준다", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await loginAsAdmin(page);
  const listUrl = `/admin/products?q=${encodeURIComponent("E2E 기존")}&status=active`;
  await page.goto(listUrl);
  await page.reload();

  await expect(
    page.getByRole("link", { name: "E2E 기존 이미지 상품" }),
  ).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveValue("E2E 기존");
  const html = await (await page.request.get(listUrl)).text();
  // React가 큰 표를 나눠 보내며 Spinner를 앞에 넣을 수 있으므로, 서버가 그린 표가 있는지로 확인한다.
  expect(html).toContain('aria-label="목록"');
  expect(pageErrors).toEqual([]);
});

test("고른 리뷰 정렬은 새로고침한 뒤에도 남는다", async ({ page }) => {
  const reviews = page.getByRole("listitem").filter({ hasText: /E2E 리뷰/ });
  const highRatingButton = page.getByRole("button", { name: "평점 높은순" });
  const session = waitForSession(page);
  await page.goto("/products/favor/64b000000000000000000002");
  await session;
  await expect(reviews).toHaveText([/E2E 리뷰 최신/, /E2E 리뷰 만점/]);

  await highRatingButton.click();

  await expect(page).toHaveURL(/\?sort=RATING_HIGH$/);
  await expect(reviews).toHaveText([/E2E 리뷰 만점/, /E2E 리뷰 최신/]);

  await page.reload();

  await expect(highRatingButton).toHaveAttribute("aria-pressed", "true");
  await expect(reviews).toHaveText([/E2E 리뷰 만점/, /E2E 리뷰 최신/]);
});

test("필터를 바꿔 목록을 기다리는 동안에도 이전 행과 페이지 버튼, 표의 높이와 열 제목이 그대로다", async ({
  page,
}) => {
  await loginAsAdmin(page);
  await page.goto("/admin/products");
  await expect(
    page.getByRole("link", { name: "E2E 기존 이미지 상품" }),
  ).toBeVisible();
  const readHeadings = () =>
    page.getByRole("columnheader").evaluateAll((headings) =>
      headings.map((heading) => {
        const { x, width } = heading.getBoundingClientRect();
        const label = document.createRange();
        label.selectNodeContents(heading);
        return {
          text: heading.textContent,
          x: Math.round(x),
          width: Math.round(width),
          labelX: Math.round(label.getBoundingClientRect().x),
          icons: heading.querySelectorAll("svg").length,
        };
      }),
    );
  const loadedHeadings = await readHeadings();
  const readTableHeight = () =>
    page
      .getByRole("table")
      .evaluate((element) => element.getBoundingClientRect().height);
  const loadedTableHeight = await readTableHeight();
  const body = page.getByLabel("목록", { exact: true });
  const secondPageButton = page.getByRole("button", { name: "2페이지" });
  await expect(secondPageButton).toBeVisible();

  let releaseList!: () => void;
  const listReleased = new Promise<void>((resolve) => (releaseList = resolve));
  await page.route("**/api/admin/products?*", async (route) => {
    await listReleased;
    await route.continue();
  });
  await page.getByRole("combobox", { name: "상태" }).first().click();
  await page.getByRole("option", { name: "품절" }).click();

  await expect(page.getByLabel("목록 불러오는 중")).toBeVisible();
  await expect(body).toHaveAttribute("aria-busy", "true");
  const previousRowLink = body.getByRole("link", {
    name: "E2E 기존 이미지 상품",
    includeHidden: true,
  });
  await expect(previousRowLink).toBeVisible();
  // 막힌 행의 링크는 포커스를 받지 못한다.
  expect(
    await previousRowLink.evaluate((element) => {
      (element as HTMLElement).focus();
      return document.activeElement === element;
    }),
  ).toBe(false);
  await expect(secondPageButton).toBeVisible();
  expect(await readTableHeight()).toBe(loadedTableHeight);
  expect(await readHeadings()).toEqual(loadedHeadings);

  releaseList();
  await expect(body).not.toHaveAttribute("aria-busy");
  await expect(page.getByText("조건에 맞는 항목이 없습니다")).toBeVisible();
  expect(await readHeadings()).toEqual(loadedHeadings);
});

test("가려진 열이 있는 상품 목록에서 키보드로 버튼을 눌러 마지막 열까지 볼 수 있다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await loginAsAdmin(page);
  await page.goto("/admin/products");
  const lastHeading = page.getByRole("columnheader", { name: "관리" });
  const leftButton = page.getByRole("button", { name: "왼쪽 열 보기" });
  const rightButton = page.getByRole("button", { name: "오른쪽 열 보기" });
  await expect(rightButton).toBeVisible();
  await expect(leftButton).toHaveCount(0);
  await expect(lastHeading).not.toBeInViewport();

  // 부드러운 이동이 끝난 횟수를 남겨, 버튼과 포커스가 정해진 뒤에 다음 키를 누른다.
  const scrollArea = page.locator('[data-slot="table-container"]');
  await scrollArea.evaluate((element) => {
    let scrollCount = 0;
    element.addEventListener("scrollend", () => {
      scrollCount += 1;
      element.setAttribute("data-scroll-count", String(scrollCount));
    });
  });
  await rightButton.focus();
  for (let count = 1; await rightButton.isVisible(); count += 1) {
    await expect(rightButton).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(scrollArea).toHaveAttribute(
      "data-scroll-count",
      String(count),
    );
  }

  await expect(lastHeading).toBeInViewport({ ratio: 0.9 });
  await expect(leftButton).toBeFocused();
});

test("관리자 표는 스크롤바 없이 가로로 스크롤되고 동작 줄이기 설정에서는 바로 이동한다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await loginAsAdmin(page);
  await page.goto("/admin/products");
  // 첫 로딩 표가 목록으로 바뀌는 동안에는 두 표가 함께 있으므로 목록이 보일 때까지 기다린다.
  await expect(page.getByText("E2E 기존 이미지 상품")).toBeVisible();
  const scrollArea = page.locator('[data-slot="table-container"]');
  await expect(scrollArea).toHaveCSS("scrollbar-width", "none");
  await expect(scrollArea).toHaveCSS("scroll-behavior", "smooth");

  await scrollArea.hover();
  await page.mouse.wheel(5_000, 0);
  await expect(page.getByRole("columnheader", { name: "관리" })).toBeInViewport(
    { ratio: 0.9 },
  );

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(scrollArea).toHaveCSS("scroll-behavior", "auto");
});

test("없는 상품의 수정 화면은 헤더를 유지한 채 관리자 404를 보여준다", async ({
  page,
}) => {
  await loginAsAdmin(page);
  await page.goto("/admin/products/000000000000000000000000/edit");

  await expect(
    page.getByRole("heading", { name: "요청한 항목을 찾을 수 없습니다" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "주문 관리" })).toBeVisible();
  await page.getByRole("link", { name: "대시보드로 이동" }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test("800px 화면에서도 관리자 메뉴로 이동하고 로그아웃하면 홈으로 이동한다", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 768 });
  await loginAsAdmin(page);
  await page.goto("/admin");
  await expect(
    page.getByText(/관리자 대시보드에 오신 것을 환영합니다/),
  ).toBeVisible();

  const header = page.getByRole("banner");
  const accountMenuButton = header.getByRole("button", {
    name: "사용자 메뉴",
  });
  await expect(accountMenuButton).toBeVisible();
  // 창은 800px이어도 헤더는 본문과 같은 너비를 유지해 배경이 끊기지 않는다.
  expect((await header.boundingBox())?.width).toBe(1024);

  await header.getByRole("link", { name: "주문 관리" }).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "주문 관리" }),
  ).toBeVisible();
  // 마우스를 올린 상태의 배경과 섞이지 않도록 포인터를 메뉴 밖으로 옮기고 포커스를 뺀다.
  await page.mouse.move(400, 700);
  await header
    .getByRole("link", { name: "주문 관리" })
    .evaluate((element) => element.blur());
  await expect(header.getByRole("link", { name: "리뷰 관리" })).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(header.getByRole("link", { name: "주문 관리" })).not.toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );

  await header.getByRole("button", { name: "상품 관리", exact: true }).hover();
  await header.getByRole("link", { name: "상품 목록" }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await expect(
    page.getByRole("link", { name: "E2E 기존 이미지 상품" }),
  ).toBeVisible();

  await accountMenuButton.click();
  await Promise.all([
    page.waitForEvent("load"),
    page.getByRole("menuitem", { name: "로그아웃" }).click(),
  ]);
  // 로그인 화면으로 보내는 처리와 겹칠 수 있어 이동이 모두 끝난 뒤의 주소를 확인한다.
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/$/);
});

const checkoutProductPath = `/products/invitation/${checkoutProductId}`;
const candleProductId = "64b000000000000000000002";
const candleProductPath = `/products/favor/${candleProductId}`;

async function purchaseProduct(page: Page, productPath: string) {
  await page.goto(productPath);
  await page.getByRole("button", { name: "구매하기" }).click();
}

async function fillBuyerInfo(page: Page) {
  await page.getByLabel("이름").fill("테스트 구매자");
  await page.locator('input[name="buyerPhone"]').fill("010-1234-5678");
  await page.getByLabel("이메일").fill("buyer-e2e@example.com");
  await page.getByLabel(/구매조건 확인 및 결제 진행에 동의/).click();
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: "결제하기" })).toBeVisible();
}

async function approvePaymentOnReturn(page: Page) {
  // 브라우저 SDK 대역이 복귀 URL을 열 때 실제 주문 번호로 결제를 승인한다.
  await page.route("**/payment/result?*", async (route) => {
    const paymentId = new URL(route.request().url()).searchParams.get(
      "paymentId",
    );
    if (!paymentId) throw new Error("결제 복귀 URL에 paymentId가 없습니다.");
    const approval = await page.request.post(
      `http://127.0.0.1:${PORTONE_PORT}/payments/${encodeURIComponent(paymentId)}`,
    );
    expect(approval.status()).toBe(204);
    await route.continue();
  });
}

test("mock PG 리디렉션으로 복귀해 실제 주문의 결제를 완료한다", async ({
  page,
}) => {
  const navigatedPaths: string[] = [];
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame())
      navigatedPaths.push(new URL(frame.url()).pathname);
  });

  await loginAsUser(page);
  await purchaseProduct(page, checkoutProductPath);
  await fillBuyerInfo(page);
  await approvePaymentOnReturn(page);
  await page.getByRole("button", { name: "결제하기" }).click();

  await expect(page).toHaveURL(/\/payment\/success\?orderId=ORDER-/, {
    timeout: 30_000,
  });
  expect(navigatedPaths).toContain("/payment/result");
  await expect(
    page.getByRole("heading", { name: "결제가 완료되었습니다!" }),
  ).toBeVisible();
  await expect(page.getByText("상품 정보를 찾을 수 없습니다.")).toHaveCount(0);
  const orderId = new URL(page.url()).searchParams.get("orderId");
  if (!orderId) throw new Error("결제 완료 URL에 orderId가 없습니다.");
  await page.reload();
  // 저장 상태를 읽은 뒤의 클라이언트 이동까지 지켜본 다음 확인한다.
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/payment\/success\?orderId=ORDER-/);
  await expect(page.getByText(orderId, { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "주문 내역 확인" }).click();
  await expect(page.getByText("E2E 결제 상품")).toBeVisible();
  // 기본 데이터의 청첩장 주문도 같은 상태라 방금 결제한 주문의 카드로 좁힌다.
  const orderCard = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "E2E 결제 상품" });
  await expect(
    orderCard.getByText("정보입력 대기", { exact: true }),
  ).toBeVisible();
  await orderCard.getByRole("link", { name: "청첩장 만들기" }).click();
  await expect(page).toHaveURL(/\/my-invitations\/[0-9a-f]{24}$/, {
    timeout: 20_000,
  });
  await expect(
    page.getByText(
      "청첩장을 저장하면 미리보기와 발행 기능을 사용할 수 있습니다.",
    ),
  ).toBeVisible();
});

test("저장한 청첩장은 채워진 폼으로 열리고 고쳐 저장한 내용이 다시 열어도 보인다", async ({
  page,
}) => {
  await loginAsUser(page);
  await page.goto("/my-orders");
  await page.getByRole("link", { name: "청첩장 수정하기" }).click();
  await expect(page).toHaveURL(/\/my-invitations\/[0-9a-f]{24}$/, {
    timeout: 20_000,
  });
  await expect(page.getByLabel("예식장명")).toHaveValue("E2E 웨딩홀");
  await expect(page.getByLabel("결혼식 시간")).toHaveValue("14:30");

  // 서버가 그린 HTML에 이미 저장한 값이 있다.
  const response = await page.request.get(page.url());
  expect(await response.text()).toContain('value="E2E 웨딩홀"');

  await page.getByLabel("예식장명").fill("바꾼 웨딩홀");
  // 저장 버튼은 폼 끝이 화면에 들어와야 나타난다.
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.getByRole("button", { name: "저장하기" }).click();
  await expect(page).toHaveURL(/\/my-orders$/, { timeout: 20_000 });

  // 뒤로 돌아온 화면에도 저장 전 값이 남지 않는다.
  await page.goBack();
  await expect(page).toHaveURL(/\/my-invitations\/[0-9a-f]{24}$/);
  await expect(page.getByLabel("예식장명")).toHaveValue("바꾼 웨딩홀");

  await page.getByRole("link", { name: "주문 목록으로" }).click();
  await page.getByRole("link", { name: "청첩장 수정하기" }).click();
  await expect(page.getByLabel("예식장명")).toHaveValue("바꾼 웨딩홀");
});

test("로그인하지 않고 구매하면 로그인한 뒤 고른 상품의 주문 폼으로 돌아온다", async ({
  page,
}) => {
  await purchaseProduct(page, checkoutProductPath);
  await expect(page).toHaveURL(
    new RegExp(`/login\\?productId=${checkoutProductId}$`),
  );

  await page.getByLabel("이메일").fill(buyer.email);
  await page.getByLabel("비밀번호").fill(buyer.password);
  await page.getByRole("button", { name: "로그인" }).click();

  await expect(page).toHaveURL(
    new RegExp(`/payment\\?productId=${checkoutProductId}$`),
    { timeout: 20_000 },
  );
  await expect(page.getByText("구매자 정보")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "E2E 결제 상품" }),
  ).toBeVisible();
});

test("고른 값 없이 주문 폼을 열면 상품 상세로 보낸다", async ({ page }) => {
  await loginAsUser(page);

  // 새 탭처럼 저장된 선택 없이 주소를 바로 연다.
  await page.goto(`/payment?productId=${checkoutProductId}`);
  // 개발 서버는 effect를 두 번 실행해 같은 안내가 두 번 나올 수 있다.
  await expect(
    page
      .getByRole("region", { name: /^Notifications/ })
      .getByText("수량을 다시 선택해주세요.")
      .first(),
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${checkoutProductPath}$`));
});

// 위 테스트와 합치지 않는다. 같은 주문 폼에서 상품 상세로 이미 이동한 적이 있으면, 뒤로
// 갔을 때 브라우저가 그 응답을 캐시에서 꺼내고 Next.js 개발 서버의 디버그 데이터는 다시
// 오지 않아 이동이 끝나지 않는다.
test("다른 상품을 주문한 뒤 이전 주문 폼으로 돌아오면 상품 상세로 보낸다", async ({
  page,
}) => {
  await loginAsUser(page);
  await purchaseProduct(page, checkoutProductPath);
  await expect(page.getByText("구매자 정보")).toBeVisible();
  await purchaseProduct(page, candleProductPath);
  await expect(page.getByLabel("받는 분")).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${candleProductPath}$`));
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${checkoutProductPath}$`));
});

test("저장된 값을 바꿔도 배송지 폼과 가격은 DB의 상품을 따른다", async ({
  page,
}) => {
  await loginAsUser(page);
  await page.evaluate((productId) => {
    sessionStorage.setItem(
      "order-storage",
      JSON.stringify({
        state: {
          order: {
            productId,
            quantity: 1,
            productType: "digital",
            discountedPrice: 1,
            finalPrice: 1,
          },
          resumePayment: null,
        },
        version: 6,
      }),
    );
  }, candleProductId);
  await page.goto(`/payment?productId=${candleProductId}`);

  await expect(page.getByLabel("받는 분")).toBeVisible();
  await expect(page.getByText("총 결제금액").locator("..")).toContainText(
    "15,000원",
  );
});

for (const { name, open } of [
  {
    name: "계정",
    open: async (page: Page) => {
      await Promise.all([waitForSession(page), page.goto("/my-profile")]);
      await expect(
        page.getByRole("heading", { name: "프로필 관리" }),
      ).toBeVisible();
    },
  },
  {
    name: "결제",
    open: async (page: Page) => {
      await purchaseProduct(page, checkoutProductPath);
      await expect(page.getByText("구매자 정보")).toBeVisible();
    },
  },
]) {
  test(`390px ${name} 화면의 서랍에서 로그아웃하면 홈으로 이동한다`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginAsUser(page);
    await open(page);

    const menu = page.getByRole("dialog", { name: "메뉴" });
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await Promise.all([
      page.waitForEvent("load"),
      menu.getByRole("button", { name: "로그아웃" }).click(),
    ]);

    // 로그인 화면으로 보내는 처리와 겹칠 수 있어 이동이 모두 끝난 뒤의 주소를 확인한다.
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/$/);
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await expect(menu.getByRole("link", { name: "로그인" })).toBeVisible();
  });
}

test("없는 상품이거나 상품 ID가 잘못된 주소면 주문 폼 대신 안내를 보여준다", async ({
  page,
}) => {
  await loginAsUser(page);

  for (const query of [
    "productId=000000000000000000000000",
    "productId=not-an-id",
    `productId=${checkoutProductId}&productId=${candleProductId}`,
  ]) {
    await page.goto(`/payment?${query}`);
    await expect(page.getByText("주문할 수 없는 상품입니다")).toBeVisible();
    await expect(page.getByText("구매자 정보")).toHaveCount(0);
  }
});

test("결제하지 않은 주문을 내 주문에서 다시 결제한다", async ({ page }) => {
  await loginAsUser(page);
  await purchaseProduct(page, checkoutProductPath);
  await fillBuyerInfo(page);
  await page.getByRole("button", { name: "결제하기" }).click();
  await expect(
    page.getByRole("heading", { name: "결제 확인에 실패했습니다" }),
  ).toBeVisible({ timeout: 30_000 });

  await page.getByRole("link", { name: "주문 내역 확인" }).click();
  await page.getByRole("button", { name: "결제하기" }).click();
  await expect(page).toHaveURL(/\/payment$/, { timeout: 20_000 });
  await expect(
    page.getByRole("heading", { name: "E2E 결제 상품" }),
  ).toBeVisible();
  await approvePaymentOnReturn(page);
  await page.getByRole("button", { name: "12,000원 재결제하기" }).click();

  await expect(page).toHaveURL(/\/payment\/success\?orderId=ORDER-/, {
    timeout: 30_000,
  });
});

test("같은 탭에서 다른 계정으로 로그인하면 이전 사용자의 주문이 보이지 않는다", async ({
  page,
}) => {
  await loginAsUser(page);
  await purchaseProduct(page, checkoutProductPath);
  await fillBuyerInfo(page);
  await approvePaymentOnReturn(page);
  await page.getByRole("button", { name: "결제하기" }).click();
  await expect(page).toHaveURL(/\/payment\/success\?orderId=ORDER-/, {
    timeout: 30_000,
  });
  const orderId = new URL(page.url()).searchParams.get("orderId");
  if (!orderId) throw new Error("결제 완료 URL에 orderId가 없습니다.");
  await page.getByRole("link", { name: "주문 내역 확인" }).click();
  await expect(page.getByText(orderId, { exact: true })).toBeVisible();

  // 목록을 다시 조회해야 SWR 캐시에 남는다. SWR은 화면을 연 뒤 5초 동안 포커스를
  // 무시하므로 응답이 올 때까지 이벤트를 다시 보낸다.
  let isOrderListRefetched = false;
  page.on("response", async (response) => {
    if (new URL(response.url()).pathname !== "/api/orders" || !response.ok())
      return;
    await response.finished();
    isOrderListRefetched = true;
  });
  await expect
    .poll(
      async () => {
        await page.evaluate(() => window.dispatchEvent(new Event("focus")));
        return isOrderListRefetched;
      },
      { timeout: 15_000 },
    )
    .toBe(true);

  // 여기부터 page.goto를 쓰면 테스트가 메모리의 캐시를 대신 지우므로 링크로만 이동한다.
  await page.getByRole("link", { name: "Tie Knot" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("button", { name: "사용자 메뉴" }).click();
  await page.getByRole("menuitem", { name: "로그아웃" }).click();
  await page
    .getByRole("banner")
    .getByRole("link", { name: "로그인", exact: true })
    .click();
  await page.getByLabel("이메일").fill(admin.email);
  await page.getByLabel("비밀번호").fill(admin.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await page.getByRole("button", { name: "사용자 메뉴" }).click();
  await page.getByRole("menuitem", { name: "주문 정보" }).click();

  await expect(page.getByRole("heading", { name: "주문 목록" })).toBeVisible();
  await expect(page.getByText(orderId, { exact: true })).toHaveCount(0);
  await expect(page.getByText("주문 내역이 없습니다.")).toBeVisible();
});
