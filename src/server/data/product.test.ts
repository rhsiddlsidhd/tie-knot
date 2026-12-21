import "server-only";
import { Types } from "mongoose";
import { afterEach, expect, it, vi } from "vitest";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { ProductModel } from "@/server/db/product";
import { updateProductService, updateProductWorkflow } from "./product";

vi.mock("@/server/db/connect", () => ({ dbConnect: async () => {} }));
vi.mock("./auth", () => ({ requireAdmin: async () => ({ userId: "admin" }) }));
afterEach(() => {
  vi.restoreAllMocks();
});

const productId = "000000000000000000000001";
const existing = { category: "favor", subCategory: "soap" } as const;

const invitation = {
  category: "mobile-invitation",
  subCategory: "wedding",
} as const;

function stubProduct(classification: typeof existing | typeof invitation) {
  const product = {
    ...buildProductInput(classification),
    _id: new Types.ObjectId(productId),
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-02"),
  };
  vi.spyOn(ProductModel.collection, "findOne").mockImplementation(
    async (filter) =>
      filter.category && filter.category !== product.category ? null : product,
  );
  vi.spyOn(ProductModel.collection, "findOneAndUpdate").mockImplementation(
    async (filter, update) => {
      if (filter.category && filter.category !== product.category) return null;
      return { ...product, ...(Array.isArray(update) ? {} : update.$set) };
    },
  );
}

it("답례품을 모바일초대장으로 바꾸면 대상이 없어 null을 반환한다", async () => {
  stubProduct(existing);
  await expect(updateProductService(productId, invitation)).resolves.toBeNull();
});

it.each([
  [existing, { category: "ceremony", subCategory: "vow-book" }],
  [invitation, existing],
] as const)(
  "%o에서 %o로 바꾸면 기존 대분류의 소분류 검증에 실패한다",
  async (current, change) => {
    stubProduct(current);
    await expect(updateProductService(productId, change)).rejects.toMatchObject(
      {
        category: "INTERNAL",
        message: expect.stringContaining("subCategory"),
      },
    );
  },
);

function stubMigratedFavor(
  concurrentEdits: ("candle" | "soap" | "deleted")[] = [],
) {
  const product = {
    ...buildProductInput(existing),
    _id: new Types.ObjectId(productId),
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-02"),
    subCategoryId: new Types.ObjectId("000000000000000000000002"),
    productType: "physical",
    deletedAt: null as Date | null,
  };
  vi.spyOn(ProductModel.collection, "findOne").mockImplementation(async () =>
    product.deletedAt ? null : { ...product },
  );
  vi.spyOn(ProductModel.collection, "findOneAndUpdate").mockImplementation(
    async (filter, update) => {
      const edit = concurrentEdits.shift();
      if (edit === "deleted") product.deletedAt = new Date("2026-01-03");
      else if (edit) {
        product.subCategory = edit;
        product.subCategoryId = new Types.ObjectId("000000000000000000000003");
      }
      if (
        product.deletedAt ||
        filter.$and?.some(
          (condition) =>
            condition.category !== product.category ||
            condition.subCategory !== product.subCategory,
        )
      )
        return null;
      if (Array.isArray(update)) throw new Error("지원하지 않는 갱신 형식");
      Object.assign(product, update.$set);
      for (const field of Object.keys(update.$unset ?? {}))
        Reflect.deleteProperty(product, field);
      return { ...product };
    },
  );
  return product;
}

it("답례품의 대분류만 예식 용품으로 보내면 기존 조합을 반환하고 이관 필드를 제거한다", async () => {
  const saved = stubMigratedFavor();
  await expect(
    updateProductService(productId, { category: "ceremony" }),
  ).resolves.toMatchObject({ category: "favor", subCategory: "soap" });
  expect(saved).toMatchObject({ category: "favor", subCategory: "soap" });
  expect(saved).not.toHaveProperty("subCategoryId");
  expect(saved).not.toHaveProperty("productType");
});

it("저장 직전 소분류가 바뀌면 최신 분류와 다시 비교해 요청한 수정과 이관 필드 제거를 적용한다", async () => {
  const saved = stubMigratedFavor(["candle"]);
  await expect(
    updateProductService(productId, {
      category: "favor",
      subCategory: "soap",
      title: "새 이름",
    }),
  ).resolves.toMatchObject({
    category: "favor",
    subCategory: "soap",
    title: "새 이름",
  });
  expect(saved).not.toHaveProperty("subCategoryId");
  expect(saved).not.toHaveProperty("productType");
});

it("저장 직전에 삭제된 상품은 null을 반환한다", async () => {
  stubMigratedFavor(["deleted"]);
  await expect(updateProductService(productId, existing)).resolves.toBeNull();
});

it("재시도 직전에도 분류가 바뀌면 추가로 덮어쓰지 않는다", async () => {
  const saved = stubMigratedFavor(["candle", "soap"]);
  await updateProductService(productId, { ...existing, title: "새 이름" });
  expect(saved.title).toBe("테스트 샘플 상품");
});

it.each([
  { subCategory: "candle" },
  { category: "favor", subCategory: "candle" },
] as const)(
  "같은 대분류에서 %o로 변경하면 이관 필드 둘을 함께 제거한다",
  async (change) => {
    vi.spyOn(ProductModel.collection, "findOne").mockResolvedValue(existing);
    const write = vi
      .spyOn(ProductModel.collection, "findOneAndUpdate")
      .mockResolvedValue(null);
    await updateProductService(productId, change);
    expect(write.mock.calls[0]?.[1]).toMatchObject({
      $set: { subCategory: "candle" },
      $unset: { subCategoryId: 1, productType: 1 },
    });
  },
);

it.each([existing, { title: "새 이름" }])(
  "분류가 그대로인 %o 수정은 이관 필드를 보존한다",
  async (change) => {
    vi.spyOn(ProductModel.collection, "findOne").mockResolvedValue(existing);
    const write = vi
      .spyOn(ProductModel.collection, "findOneAndUpdate")
      .mockResolvedValue(null);
    await updateProductService(productId, change);
    const update = write.mock.calls[0]?.[1];
    expect(update).toHaveProperty("$set");
    expect(update).not.toHaveProperty("$unset");
  },
);

it("미리보기 입력이 없는 상품 수정은 기존 미리보기 주소를 보존한다", async () => {
  const input = buildProductInput();
  vi.spyOn(ProductModel.collection, "findOne").mockResolvedValue(input);
  vi.spyOn(ProductModel.collection, "findOneAndUpdate").mockImplementation(
    async (_filter, update) => ({
      ...input,
      _id: new Types.ObjectId(productId),
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-02"),
      previewUrl: "https://example.com/old.jpg",
      ...(Array.isArray(update) ? {} : update.$set),
    }),
  );
  const product = await updateProductWorkflow(productId, input);
  expect(product.previewUrl).toBe("https://example.com/old.jpg");
});
