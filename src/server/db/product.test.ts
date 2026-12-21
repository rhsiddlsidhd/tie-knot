import "server-only";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Types } from "mongoose";
import { CategoryModel } from "@/server/db/category";
import { ProductModel } from "@/server/db/product";
import { buildProductInput } from "@test/support/factories/build-product-input";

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

it("기존 분류와 함께 선택한 소분류 ID와 상품 유형을 보존한다", () => {
  const product = new ProductModel({
    ...buildProductInput(),
    subCategoryId: "64b000000000000000000001",
    productType: "mobile-invitation",
  });
  expect(product.get("subCategoryId")?.toString()).toBe(
    "64b000000000000000000001",
  );
  expect(product.get("productType")).toBe("mobile-invitation");
});

it("알 수 없는 상품 유형은 저장할 수 없다", async () => {
  const product = new ProductModel({
    ...buildProductInput(),
    productType: "favor",
  });
  await expect(product.validate()).rejects.toMatchObject({
    errors: { productType: { kind: "enum" } },
  });
});

const childId = new Types.ObjectId("64b000000000000000000011");
const parentId = new Types.ObjectId("64b000000000000000000012");

function stubSoapCategory(key = "category:event-favor", slug = "gifts") {
  vi.spyOn(CategoryModel.collection, "findOne").mockImplementation(
    async (filter) => {
      if (!(filter._id instanceof Types.ObjectId)) return null;
      if (childId.equals(filter._id))
        return { _id: childId, parentId, slug: "soap" };
      if (
        parentId.equals(filter._id) &&
        filter.parentId === null &&
        (filter.slug === undefined || filter.slug === slug) &&
        (filter.key === undefined || filter.key === key)
      )
        return { _id: parentId, parentId: null, key, slug };
      return null;
    },
  );
}

it("대분류 slug가 favor여도 부모 key가 다르면 소분류를 거부한다", async () => {
  stubSoapCategory("category:other", "favor");
  const product = new ProductModel({
    ...buildProductInput({ category: "favor", subCategory: "soap" }),
    subCategoryId: childId,
  });
  await expect(product.validate()).rejects.toMatchObject({
    errors: { subCategoryId: { kind: "user defined" } },
  });
});

it("상품 문서에 다른 대분류의 소분류 ID를 지정하면 거부한다", async () => {
  stubSoapCategory();
  const product = new ProductModel({
    ...buildProductInput(),
    subCategoryId: childId,
  });
  await expect(product.validate()).rejects.toMatchObject({
    errors: { subCategoryId: { kind: "user defined" } },
  });
});

it("소분류 ID만 갱신할 때 저장된 대분류와 부모가 다르면 거부한다", async () => {
  stubSoapCategory();
  vi.spyOn(ProductModel.collection, "findOne").mockResolvedValue({
    category: "ceremony",
  });
  await expect(
    ProductModel.findOneAndUpdate(
      {},
      { $set: { subCategoryId: childId } },
      { runValidators: true },
    ),
  ).rejects.toMatchObject({
    errors: { subCategoryId: { kind: "user defined" } },
  });
});

it("부모 slug가 달라도 갱신할 대분류와 부모 key가 일치하면 허용한다", async () => {
  stubSoapCategory();
  vi.spyOn(ProductModel.collection, "findOne").mockResolvedValue({
    category: "ceremony",
  });
  await expect(
    ProductModel.findOneAndUpdate(
      {},
      { $set: { category: "favor", subCategoryId: childId } },
      { runValidators: true, overwriteDiscriminatorKey: true },
    ),
  ).resolves.toBeNull();
});

it.each([null, undefined])(
  "소분류 ID가 %s이면 허용한다",
  async (subCategoryId) => {
    vi.spyOn(CategoryModel.collection, "findOne").mockResolvedValue(null);
    const product = new ProductModel({ ...buildProductInput(), subCategoryId });
    await expect(product.validate()).resolves.toBeUndefined();
  },
);

it.each([
  ["subCategory", "candle"],
  ["subCategoryId", childId],
] as const)(
  "기존 상품의 대분류가 null이면 %s 수정을 거부한다",
  async (field, value) => {
    vi.spyOn(ProductModel.collection, "findOne").mockResolvedValue({
      category: null,
      subCategory: "soap",
    });
    stubSoapCategory();
    await expect(
      ProductModel.findOneAndUpdate(
        {},
        { $set: { [field]: value } },
        { runValidators: true },
      ),
    ).rejects.toMatchObject({ errors: { [field]: { kind: "user defined" } } });
  },
);

it("대상 상품이 없으면 소분류 검증 오류 없이 null을 반환한다", async () => {
  vi.spyOn(ProductModel.collection, "findOne").mockResolvedValue(null);
  await expect(
    ProductModel.findOneAndUpdate(
      {},
      { $set: { subCategory: "candle", subCategoryId: childId } },
      { runValidators: true },
    ),
  ).resolves.toBeNull();
});
