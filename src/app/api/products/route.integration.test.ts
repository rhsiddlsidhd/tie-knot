// @vitest-environment node
//
// GET /api/products는 상품 목록 "더보기" 전용 route.ts다 — 첫 페이지는
// Server Component(page.tsx)가 listPublicProducts를 직접 호출하고,
// 이 route.ts는 cursor 기반 다음 페이지 요청과 category/subCategory 필터를 검증한다
// (feat/product-list-cursor-pagination, issue #81).
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { insertProduct } from "@test/support/setup/seed-product";
import { clearCollections } from "@test/support/setup/clear-collections";
import { GET } from "./route";
import { INVITATION_CATEGORY } from "@/domain/product-category";

const buildRequest = (query: string) =>
  new NextRequest(`http://localhost/api/products${query}`);

describe("GET /api/products", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("category 파라미터 없이 호출하면 전체 상품을 페이지 envelope으로 반환한다", async () => {
    await insertProduct(buildProductInput({ title: "상품1" }));
    await insertProduct(buildProductInput({ title: "상품2" }));

    const res = await GET(buildRequest(""));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.items).toHaveLength(2);
    expect(body.data.nextCursor).toBeNull();
  });

  it("category=invitation으로 필터링하면 해당 카테고리 상품만 반환한다", async () => {
    await insertProduct(
      buildProductInput({
        title: "상품1",
        category: INVITATION_CATEGORY,
      }),
    );

    const res = await GET(buildRequest(`?category=${INVITATION_CATEGORY}`));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0].category).toBe(INVITATION_CATEGORY);
  });

  it("subCategory로 필터링하면 해당 subCategory 상품만 반환한다", async () => {
    await insertProduct(
      buildProductInput({
        title: "비누",
        category: "favor",
        subCategory: "soap",
      }),
    );
    await insertProduct(
      buildProductInput({
        title: "답례 캔들",
        category: "favor",
        subCategory: "candle",
      }),
    );

    const res = await GET(buildRequest("?category=favor&subCategory=candle"));
    const body = await res.json();

    expect(body.data.items.map((p: { title: string }) => p.title)).toEqual([
      "답례 캔들",
    ]);
  });

  it("PRODUCT_CATEGORIES에 없는 category 값이면 400 VALIDATION 에러를 반환한다 (orderListQuerySchema와 동일한 enum 검증 방침)", async () => {
    await insertProduct(buildProductInput({ title: "상품1" }));

    const res = await GET(buildRequest("?category=nonexistent"));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.success).toBe(false);
    expect(body.error.status).toBe(400);
  });

  it("active이면서 삭제되지 않은 공개 상품만 반환한다", async () => {
    await insertProduct(buildProductInput({ title: "공개상품" }));
    await insertProduct(
      buildProductInput({ title: "비활성상품", status: "inactive" }),
    );
    await insertProduct(
      buildProductInput({ title: "품절상품", status: "soldOut" }),
    );

    const res = await GET(buildRequest(""));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(
      body.data.items.map((product: { title: string }) => product.title),
    ).toEqual(["공개상품"]);
  });

  it("검색어, 정렬, 가격대를 함께 적용하고 계산한 필드는 내보내지 않는다", async () => {
    await insertProduct(
      buildProductInput({ title: "캔들 큰 것", price: 9000 }),
    );
    await insertProduct(
      buildProductInput({ title: "캔들 작은 것", price: 5000 }),
    );
    await insertProduct(
      buildProductInput({ title: "캔들 세트", price: 20000 }),
    );
    await insertProduct(buildProductInput({ title: "비누", price: 3000 }));

    const plain = await (await GET(buildRequest(""))).json();
    const res = await GET(
      buildRequest(
        `?q=${encodeURIComponent("캔들")}&sort=PRICE_LOW&price=UNDER-10k`,
      ),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(
      body.data.items.map((product: { title: string }) => product.title),
    ).toEqual(["캔들 작은 것", "캔들 큰 것"]);
    expect(Object.keys(body.data.items[0]).sort()).toEqual(
      Object.keys(plain.data.items[0]).sort(),
    );
  });

  it("잘못된 형식의 cursor면 400 VALIDATION 에러를 반환한다", async () => {
    const res = await GET(buildRequest("?cursor=not-a-valid-cursor"));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.success).toBe(false);
    expect(body.error.status).toBe(400);
  });
});
