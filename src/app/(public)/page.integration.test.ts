// @vitest-environment node
// 실제 DB를 거쳐 홈 인기 상품 구역에 전달된 데이터를 렌더링 없이 확인한다.
import { Children, isValidElement } from "react";
import { PopularProductsSection } from "./_components/PopularProductsSection";
import type { Product } from "@/domain/product";
import { describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import mongoose from "mongoose";
import type * as ProductServiceModule from "@/server/data/product";
import { dbConnect } from "@/server/db/connect";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { clearCollections } from "@test/support/setup/clear-collections";
import { ProductModel } from "@/server/db/product";

// getPopularProductsService만 vi.fn으로 감싸 개별 테스트에서 override할 수
// 있게 하고, 기본 동작은 실제 구현(actual)을 그대로 위임한다 — 그 외
// createProductService/updateProductLikeService/getProductService는 실제
// 구현 그대로(spread) 둔다.
vi.mock("@/server/data/product", async (importOriginal) => {
  const actual = await importOriginal<typeof ProductServiceModule>();
  return {
    ...actual,
    getPopularProductsService: vi.fn(actual.getPopularProductsService),
  };
});

import {
  createProductService,
  getPopularProductsService,
  updateProductLikeService,
} from "@/server/data/product";
import page from "./page";

async function loadPopularProducts() {
  const element = await page();
  for (const child of Children.toArray(element.props.children)) {
    if (
      isValidElement<{ products: Product[] }>(child) &&
      child.type === PopularProductsSection
    )
      return child.props.products;
  }
  throw new Error("인기 상품 구역이 없습니다");
}

const likeNTimes = async (productId: string, n: number) => {
  for (let i = 0; i < n; i++) {
    await updateProductLikeService(
      productId,
      new mongoose.Types.ObjectId().toString(),
    );
  }
};

describe("(public)/page — 통합(DB~page.tsx 데이터 배선)", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
    vi.mocked(getPopularProductsService).mockClear();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("골든패스: DB에 좋아요 상품을 시딩하면 실제 getPopularProductsService 결과가 그대로 인기 상품 구역의 products prop으로 전달된다", async () => {
    await createProductService(buildProductInput({ title: "1위" }));
    await createProductService(buildProductInput({ title: "2위" }));
    await createProductService(buildProductInput({ title: "3위" }));
    await createProductService(buildProductInput({ title: "4위" }));
    const p1 = await ProductModel.findOne({ title: "1위" }).lean().orFail();
    const p2 = await ProductModel.findOne({ title: "2위" }).lean().orFail();
    const p3 = await ProductModel.findOne({ title: "3위" }).lean().orFail();
    const p4 = await ProductModel.findOne({ title: "4위" }).lean().orFail();

    await likeNTimes(p1._id.toString(), 4);
    await likeNTimes(p2._id.toString(), 3);
    await likeNTimes(p3._id.toString(), 2);
    await likeNTimes(p4._id.toString(), 1);

    const products = await loadPopularProducts();

    expect(products.map((p: { title: string }) => p.title)).toEqual([
      "1위",
      "2위",
      "3위",
      "4위",
    ]);
    // ISR 공유 캐시(revalidate=600)라 userId를 넘기지 않는다 — 항상 isLiked: false
    // (01_api_contract.md §3, 01_ui_flow.md §1.1).
    expect(
      products.every((p: { isLiked: boolean }) => p.isLiked === false),
    ).toBe(true);
    // page.tsx가 인기 상품 상한 8개를 명시적으로 넘겨 호출하는 배선 확인.
    expect(getPopularProductsService).toHaveBeenCalledWith(8);
  });

  it("에러 흐름: getPopularProductsService가 throw해도 page()는 reject하지 않고 popularProducts가 빈 배열로 흡수된다 (.catch(() => []))", async () => {
    vi.mocked(getPopularProductsService).mockRejectedValueOnce(
      new Error("DB 커넥션 실패 시뮬레이션"),
    );

    // reject가 흡수되지 않으면 이 await 자체가 던지면서 테스트가 실패한다 —
    // 즉 "Home 전체가 죽지 않는다"는 이 await가 정상 resolve된다는 사실 자체로 증명된다.
    const products = await loadPopularProducts();

    expect(products).toEqual([]);
  });
});
