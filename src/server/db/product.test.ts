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
