import "server-only";
import { expect, it, vi } from "vitest";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { updateProduct } from "./product";

vi.mock("@/server/db/connect", () => ({ dbConnect: async () => {} }));
vi.mock("./auth", () => ({ requireAdmin: async () => ({ userId: "admin" }) }));
vi.mock("@/server/db/product", () => ({
  ProductModel: {
    findOne: () => ({
      select: () => ({ lean: async () => ({ productType: "digital" }) }),
    }),
  },
  MobileInvitationProductModel: {
    findOneAndUpdate: async (
      filter: { _id: string },
      update: Record<string, unknown>,
    ) => ({
      _id: filter._id,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-02"),
      previewUrl: "https://example.com/old.jpg",
      ...update,
    }),
  },
}));

it("미리보기 입력이 없는 상품 수정은 기존 미리보기 주소를 보존한다", async () => {
  const product = await updateProduct(
    "000000000000000000000001",
    buildProductInput(),
  );
  expect(product.previewUrl).toBe("https://example.com/old.jpg");
});
