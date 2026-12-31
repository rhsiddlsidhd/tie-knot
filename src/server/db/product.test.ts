import "server-only";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProductModel } from "@/server/db/product";

beforeEach(() => {
  vi.spyOn(ProductModel.collection, "findOneAndUpdate").mockResolvedValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("할인 필드를 개별 갱신할 때도 100%를 초과하는 할인율을 거부한다", async () => {
  await expect(
    ProductModel.findOneAndUpdate(
      {},
      { $set: { "discount.discountType": "rate", "discount.value": 1.1 } },
      { runValidators: true },
    ),
  ).rejects.toMatchObject({
    errors: { "discount.value": { message: "할인율은 100% 이하여야 합니다." } },
  });
});

it("정액 할인 상품의 할인 금액은 1보다 크게 변경할 수 있다", async () => {
  await expect(
    ProductModel.findOneAndUpdate(
      { "discount.discountType": "amount" },
      { $set: { "discount.value": 3000 } },
      { runValidators: true },
    ),
  ).resolves.toBeNull();
});

it("프리미엄 필드와 인덱스가 없고 추천 필터 인덱스는 유지한다", () => {
  const indexes = ProductModel.schema.indexes().map(([fields]) => fields);

  expect(ProductModel.schema.path("isPremium")).toBeUndefined();
  expect(ProductModel.schema.path("featureIds")).toBeUndefined();
  for (const fields of indexes) {
    expect(fields).not.toHaveProperty("isPremium");
    expect(fields).not.toHaveProperty("featureIds");
  }
  expect(indexes).toContainEqual({
    deletedAt: 1,
    isFeatured: 1,
    createdAt: -1,
    _id: -1,
  });
});
