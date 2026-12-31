import { checkoutProductId } from "@test/support/e2e/environment.mjs";
import { expect, test } from "@test/support/playwright/fixtures";

const PUBLIC_ROUTES = [
  "/",
  "/support",
  "/products/search",
  "/products",
  "/products/invitation",
  "/products/favor",
  `/products/invitation/${checkoutProductId}`,
  "/login",
  "/signup",
  "/find-id",
  "/find-password",
  "/change-password?t=route-smoke",
  "/payment/result",
  "/preview/sample",
  "/preview/sample/blossom",
  "/invitations/sample-public-key",
] as const;

const PROTECTED_ROUTES = [
  "/my-orders",
  "/my-orders/order-smoke",
  "/my-invitations/order-smoke",
  "/my-invitations/order-smoke/preview",
  "/my-profile",
  "/payment",
  "/payment/success?orderId=order-smoke",
  "/admin",
  "/admin/orders",
  "/admin/products",
  "/admin/products/new",
  "/admin/reviews",
  "/admin/users",
] as const;

// 카테고리 값을 바꾸기 전의 주소와 옮겨 갈 주소다. 원래 쿼리는 도착 주소에 남는다.
const OLD_CATEGORY_REDIRECTS = [
  [
    "/products/mobile-invitation?subCategory=wedding",
    "/products/invitation/sub/mobile-wedding-invitation?subCategory=wedding",
  ],
  ["/products/mobile-invitation", "/products/invitation"],
  [
    "/products/mobile-invitation?utm_source=share",
    "/products/invitation?utm_source=share",
  ],
  [
    `/products/mobile-invitation/${checkoutProductId}`,
    `/products/invitation/${checkoutProductId}`,
  ],
  [
    "/products/guestbook?subCategory=book",
    "/products/guestbook/sub/paper-guestbook?subCategory=book",
  ],
  [
    "/products/ceremony?subCategory=envelope-set",
    "/products/ceremony/sub/reception-supplies?subCategory=envelope-set",
  ],
  [
    "/products/ceremony?subCategory=vow-book",
    "/products/ceremony/sub/document-case?subCategory=vow-book",
  ],
] as const;

// 소분류를 쿼리로 가리키던 주소다. 원래 쿼리는 도착 주소에 남는다.
const QUERY_SUB_CATEGORY_REDIRECTS = [
  [
    "/products/invitation?subCategory=mobile-wedding-invitation",
    "/products/invitation/sub/mobile-wedding-invitation?subCategory=mobile-wedding-invitation",
  ],
  [
    "/products/favor?subCategory=candle&q=1",
    "/products/favor/sub/candle?subCategory=candle&q=1",
  ],
  [
    "/products/accessory?subCategory=ring-pillow",
    "/products/accessory/sub/ring-pillow?subCategory=ring-pillow",
  ],
  [
    "/products/guestbook?subCategory=stamp",
    "/products/guestbook/sub/stamp?subCategory=stamp",
  ],
  [
    "/products/ceremony?subCategory=candle-holder",
    "/products/ceremony/sub/candle-holder?subCategory=candle-holder",
  ],
  // 같은 키가 두 번 오면 마지막 값으로 판단한다.
  [
    "/products/favor?subCategory=candle&subCategory=soap",
    "/products/favor/sub/soap?subCategory=candle&subCategory=soap",
  ],
] as const;

test.describe("옛 카테고리 주소", () => {
  for (const [from, to] of OLD_CATEGORY_REDIRECTS) {
    test(`${from} 요청을 ${to}로 임시 이동시킨다`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });

      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe(to);
    });
  }
});

test.describe("소분류를 쿼리로 가리키던 주소", () => {
  for (const [from, to] of QUERY_SUB_CATEGORY_REDIRECTS) {
    test(`${from} 요청을 ${to}로 임시 이동시킨다`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });

      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe(to);
    });
  }

  for (const path of [
    "/products/favor?subCategory=unknown",
    "/products/invitation?subCategory=candle",
    "/products/favor?subCategory=candlex",
    "/products/favor?subCategory=candle&subCategory=unknown",
    "/products/invitation/sub/mobile-wedding-invitation",
  ]) {
    test(`${path} 주소는 이동 없이 열린다`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });

      expect(response.status()).toBe(200);
    });
  }
});

// 목록이 정적 화면이어도 틀린 주소는 상태 코드까지 404여야 한다.
test.describe("없는 주소", () => {
  for (const path of [
    "/products/unknown",
    "/products/invitation/sub/candle",
    "/products/favor/sub",
    "/products/favor/64b0000000000000000fffff",
    "/terms",
    "/privacy",
  ]) {
    test(`${path} 요청은 404로 응답한다`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });

      expect(response.status()).toBe(404);
    });
  }
});

test.describe("옛 초대장 주소", () => {
  for (const [from, to] of [
    ["/preview/public-key-1", "/invitations/public-key-1"],
    // "sample"로 시작하는 공개 키도 샘플이 아니라 발행된 초대장이다.
    ["/preview/sample-public-key", "/invitations/sample-public-key"],
    [
      "/preview/public-key-1?utm_source=share",
      "/invitations/public-key-1?utm_source=share",
    ],
  ] as const) {
    test(`하객에게 보낸 ${from} 링크를 ${to}로 임시 이동시킨다`, async ({
      request,
    }) => {
      const response = await request.get(from, { maxRedirects: 0 });

      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe(to);
    });
  }

  for (const path of ["/preview/sample", "/preview/sample/blossom"]) {
    test(`샘플 ${path}는 이동 없이 열린다`, async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 });

      expect(response.status()).toBe(200);
    });
  }
});

test.describe("옛 결제 결과 주소", () => {
  test("/payment-result 요청을 paymentId를 유지한 채 /payment/result로 임시 이동시킨다", async ({
    request,
  }) => {
    const response = await request.get("/payment-result?paymentId=x", {
      maxRedirects: 0,
    });

    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe("/payment/result?paymentId=x");
  });

  test("새 주소는 로그인하지 않아도 이동 없이 열린다", async ({ request }) => {
    const response = await request.get("/payment/result?paymentId=x", {
      maxRedirects: 0,
    });

    expect(response.status()).toBe(200);
  });
});

test.describe("옛 검색 주소", () => {
  test("/search 요청을 쿼리를 유지한 채 /products/search로 임시 이동시킨다", async ({
    request,
  }) => {
    const response = await request.get("/search?q=candle&sort=POPULAR", {
      maxRedirects: 0,
    });

    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe(
      "/products/search?q=candle&sort=POPULAR",
    );
  });
});

test.describe("옛 청첩장 편집 주소", () => {
  for (const [from, to] of [
    ["/my-orders/order-1/mobile-invitation", "/my-invitations/order-1"],
    [
      "/my-orders/order-1/mobile-invitation/preview",
      "/my-invitations/order-1/preview",
    ],
    // 청첩장만 모은 목록은 없으므로 주문 목록으로 보낸다.
    ["/my-invitations", "/my-orders"],
  ] as const) {
    test(`${from} 요청을 ${to}로 임시 이동시킨다`, async ({ request }) => {
      const response = await request.get(from, { maxRedirects: 0 });

      expect(response.status()).toBe(307);
      expect(response.headers().location).toBe(to);
    });
  }
});

test("전체 상품 화면에서 카테고리 버튼을 누르면 카테고리 목록으로 이동한다", async ({
  page,
}) => {
  await page.goto("/products");
  await expect(
    page.getByRole("heading", { level: 1, name: "전체 상품" }),
  ).toBeVisible();

  await page
    .getByRole("main")
    .getByRole("link", { name: "초대장", exact: true })
    .click();

  await expect(page).toHaveURL(/\/products\/invitation$/);
});

test.describe("본문 영역", () => {
  for (const path of [
    "/products",
    "/products/invitation",
    `/products/invitation/${checkoutProductId}`,
  ]) {
    test(`${path} 화면의 본문 영역은 하나다`, async ({ page }) => {
      await page.goto(path);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("main")).toHaveCount(1);
    });
  }

  test("/products/search 화면의 본문 영역은 하나다", async ({ page }) => {
    await page.goto("/products/search");

    await expect(
      page.getByRole("searchbox", { name: "상품 검색" }),
    ).toBeVisible();
    await expect(page.getByRole("main")).toHaveCount(1);
  });
});

test("상품이 없는 서브카테고리는 이동하지 않고 안내하며 링크로 카테고리 목록을 연다", async ({
  page,
}) => {
  await page.goto("/products/favor/sub/soap");

  await expect(page.getByText("비누 상품이 아직 없어요")).toBeVisible();
  await expect(page).toHaveURL(/\/products\/favor\/sub\/soap$/);
  await expect(
    page.getByRole("button", { name: "비누", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("link", { name: "답례품 전체 보기" }).click();

  await expect(page).toHaveURL(/\/products\/favor$/);
  await expect(page.getByText("E2E 기존 이미지 상품")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "비누", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
});

test("상품 목록의 검색어와 정렬은 새로고침하고 소분류를 옮겨도 남는다", async ({
  page,
}) => {
  await page.goto("/products/favor");
  const search = page.getByRole("searchbox", { name: "상품 검색" });
  const product = page.getByText("E2E 기존 이미지 상품");
  await expect(product).toBeVisible();

  // 서버가 그린 화면이 입력을 받을 준비를 마치기 전이면 입력이 무시된다.
  await expect(async () => {
    await search.fill("");
    await search.fill("없는 상품");
    await expect(page).toHaveURL(/\?q=/, { timeout: 1_000 });
  }).toPass();
  await expect(page.getByText("조건에 맞는 상품이 없어요")).toBeVisible();
  await search.fill("ㄱㅈ");
  await expect(product).toBeVisible();
  await page.getByRole("button", { name: "추천순" }).click();
  await page.getByRole("menuitemradio", { name: "낮은 가격순" }).click();
  await expect(page).toHaveURL(/sort=PRICE_LOW/);

  await page.reload();
  await expect(search).toHaveValue("ㄱㅈ");
  await expect(page.getByRole("button", { name: "낮은 가격순" })).toBeVisible();
  await expect(product).toBeVisible();

  await page.getByRole("button", { name: "비누", exact: true }).click();
  await expect(page).toHaveURL(
    /\/products\/favor\/sub\/soap\?q=[^&]+&sort=PRICE_LOW$/,
  );
  await expect(search).toHaveValue("ㄱㅈ");
});

test("상품 검색 결과는 새로고침해도 같다", async ({ page }) => {
  await page.goto("/products/search");
  const search = page.getByRole("searchbox", { name: "상품 검색" });
  const found = page.getByText("E2E 기존 이미지 상품");
  const unrelated = page.getByText("E2E 결제 상품");

  // 정적 화면이 입력을 받을 준비를 마치기 전이면 입력이 무시된다.
  await expect(async () => {
    await search.fill("");
    await search.fill("답례품");
    await expect(page).toHaveURL(/\/products\/search\?q=/, { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await expect(found).toBeVisible();
  await expect(unrelated).toBeHidden();

  await page.reload();

  await expect(search).toHaveValue("답례품");
  await expect(found).toBeVisible();
  await expect(unrelated).toBeHidden();
});

test.describe("라우트 그룹 스모크", () => {
  for (const path of PUBLIC_ROUTES) {
    test(`공개 라우트 ${path}가 서버 오류 없이 응답한다`, async ({ page }) => {
      const response = await page.goto(path);

      expect(response?.status(), path).toBeLessThan(500);
      if (path !== "/login") {
        await expect(page).not.toHaveURL(/\/login$/);
      }
    });
  }

  for (const path of PROTECTED_ROUTES) {
    test(`보호 라우트 ${path}가 미인증 사용자를 로그인으로 보낸다`, async ({
      page,
    }) => {
      await page.goto(path);

      await expect(page).toHaveURL(/\/login$/);
    });
  }
});
