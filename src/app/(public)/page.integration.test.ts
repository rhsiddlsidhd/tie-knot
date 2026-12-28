// @vitest-environment node
// 실제 DB를 거쳐 홈의 상품 영역에 전달된 데이터를 렌더링 없이 확인한다.
import { Children, isValidElement, type ComponentProps } from "react";
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { ProductModel } from "@/server/db/product";
import { buildProductInput } from "@test/support/factories/build-product-input";
import {
  addProductLike,
  insertProduct,
} from "@test/support/setup/seed-product";
import { clearCollections } from "@test/support/setup/clear-collections";
import { Products } from "./_components/Products";
import page from "./page";

const loadProductTitles = async (sectionTitle: string) => {
  const element = await page();
  for (const child of Children.toArray(element.props.children)) {
    if (
      isValidElement<ComponentProps<typeof Products>>(child) &&
      child.type === Products &&
      child.props.title === sectionTitle
    )
      return child.props.products.map(({ title }) => title);
  }
  throw new Error("상품 영역이 없습니다");
};

const insertProductWith = async ({
  title,
  createdAt,
  likes,
}: {
  title: string;
  createdAt: string;
  likes: number;
}) => {
  await insertProduct(buildProductInput({ title }));
  // createdAt은 모델에서 바꿀 수 없어 컬렉션에서 직접 고정한다.
  await ProductModel.collection.updateOne(
    { title },
    { $set: { createdAt: new Date(createdAt) } },
  );
  const { _id } = await ProductModel.findOne({ title }).lean().orFail();
  for (let i = 0; i < likes; i++) {
    await addProductLike(
      _id.toString(),
      new mongoose.Types.ObjectId().toString(),
    );
  }
};

describe("홈 페이지의 상품 조회", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
    await insertProductWith({
      title: "오래된 인기 1위",
      createdAt: "2026-01-01T00:00:00.000Z",
      likes: 2,
    });
    await insertProductWith({
      title: "인기 2위",
      createdAt: "2026-01-02T00:00:00.000Z",
      likes: 1,
    });
    await insertProductWith({
      title: "좋아요 없는 최신",
      createdAt: "2026-01-03T00:00:00.000Z",
      likes: 0,
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  it("인기 상품 영역에 좋아요를 받은 상품을 좋아요 많은 순으로 넘긴다", async () => {
    expect(await loadProductTitles("인기 상품")).toEqual([
      "오래된 인기 1위",
      "인기 2위",
    ]);
  });

  it("신상품 영역에 좋아요와 관계없이 최근에 등록한 순으로 넘긴다", async () => {
    expect(await loadProductTitles("신상품")).toEqual([
      "좋아요 없는 최신",
      "인기 2위",
      "오래된 인기 1위",
    ]);
  });
});
