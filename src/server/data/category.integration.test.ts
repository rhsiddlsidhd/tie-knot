import "server-only";
import { afterAll, beforeEach, expect, it } from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { CategoryModel } from "@/server/db/category";
import {
  ProductModel,
  MobileInvitationProductModel,
} from "@/server/db/product";
import { clearCollections } from "@test/support/setup/clear-collections";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { syncCategories, migrateProductCategories } from "./category";

async function seedProduct(
  input: ConstructorParameters<typeof ProductModel>[0],
) {
  const doc = new ProductModel(input);
  await doc.validate();
  await ProductModel.collection.insertOne(doc.toObject());
  return doc;
}

beforeEach(async () => {
  await dbConnect();
  await clearCollections();
});

afterAll(async () => {
  await mongoose.disconnect();
});

it("두 번 동기화해도 대분류 5건과 해당 부모를 가진 소분류 21건이 유지된다", async () => {
  expect(await syncCategories()).toEqual({ orphaned: 0 });
  const first = await CategoryModel.find().sort("_id").lean();
  expect(first).toHaveLength(26);
  await syncCategories();
  const second = await CategoryModel.find().sort("_id").lean();
  expect(second).toEqual(first);
  const roots = second.filter(({ parentId }) => parentId === null);
  expect(roots).toHaveLength(5);
  expect(
    Object.fromEntries(
      roots.map(({ slug, _id }) => [
        slug,
        second
          .filter(({ parentId }) => parentId?.equals(_id))
          .map((child) => child.slug)
          .sort(),
      ]),
    ),
  ).toEqual({
    "mobile-invitation": ["first-birthday", "wedding"],
    favor: ["candle", "cookie", "diffuser", "handkerchief", "magnet", "soap"],
    accessory: ["hairpin", "polaroid-frame", "ring-pillow", "welcome-board"],
    guestbook: ["book", "stamp"],
    ceremony: [
      "aisle-runner",
      "candle-holder",
      "envelope-set",
      "escort-card",
      "flower-basket",
      "program-book",
      "vow-book",
    ],
  });
});

it("정의에 없는 분류를 삭제하지 않고 고아 수를 보고한다", async () => {
  const old = await CategoryModel.create({
    key: "category:retired",
    slug: "retired",
    label: "폐지 분류",
  });
  expect(await syncCategories()).toEqual({ orphaned: 1 });
  expect(await CategoryModel.findById(old._id).lean()).toMatchObject({
    key: "category:retired",
    slug: "retired",
  });
  expect(await CategoryModel.countDocuments()).toBe(27);
});

it("동기화 도중 다른 키의 대분류와 충돌하면 앞서 반영한 분류도 롤백한다", async () => {
  await CategoryModel.create({
    key: "category:old-ceremony",
    slug: "ceremony",
    label: "기존 예식 용품",
  });
  await expect(syncCategories()).rejects.toMatchObject({ code: 11000 });
  expect(await CategoryModel.countDocuments()).toBe(1);
  expect(await CategoryModel.findOne().lean()).toMatchObject({
    slug: "ceremony",
    label: "기존 예식 용품",
    parentId: null,
  });
});

it("슬러그와 표시 이름, 부모가 달라도 같은 키의 기존 ID에 코드 정의를 반영한다", async () => {
  await syncCategories();
  const soap = await CategoryModel.findOne({
    key: "subcategory:soap",
  }).orFail();
  const other = await CategoryModel.findOne({ slug: "ceremony" }).orFail();
  soap.slug = "old-soap";
  soap.label = "옛 이름";
  soap.parentId = other._id;
  await soap.save();
  await syncCategories();
  const favor = await CategoryModel.findOne({ slug: "favor" }).orFail();
  expect(await CategoryModel.findById(soap._id).lean()).toMatchObject({
    slug: "soap",
    label: "비누",
    parentId: favor._id,
  });
  expect(await CategoryModel.countDocuments({ slug: "soap" })).toBe(1);
});

it("기존 키는 해당 DB에서 부여한 ID를 유지하고 고아 수에서 제외한다", async () => {
  await CategoryModel.create({
    _id: "64b000000000000000000001",
    key: "category:event-favor",
    slug: "old-gifts",
    label: "기존 선물",
  });
  expect(await syncCategories()).toEqual({ orphaned: 0 });
  expect(
    await CategoryModel.findOne({ key: "category:event-favor" }).lean(),
  ).toMatchObject({
    _id: new mongoose.Types.ObjectId("64b000000000000000000001"),
    slug: "favor",
    label: "답례품",
  });
});

it.each(["category:missing", "subcategory:soap"])(
  "부모 키 %s가 대분류를 가리키지 않으면 앞선 수정과 추가도 롤백한다",
  async (parentKey) => {
    await CategoryModel.create({
      key: "category:event-favor",
      slug: "favor",
      label: "기존 선물",
    });
    await expect(
      syncCategories([
        {
          key: "category:event-favor",
          slug: "favor",
          label: "답례품",
          parentKey: null,
        },
        {
          key: "subcategory:soap",
          slug: "soap",
          label: "비누",
          parentKey: "category:event-favor",
        },
        { key: "subcategory:other", slug: "other", label: "기타", parentKey },
      ]),
    ).rejects.toThrow(parentKey);
    expect(await CategoryModel.find().lean()).toMatchObject([
      { key: "category:event-favor", label: "기존 선물" },
    ]);
  },
);

it("웰컴보드의 부모만 예식 용품으로 옮기고 기존 상품의 참조와 소분류 ID는 유지한다", async () => {
  const accessory = {
    key: "category:wedding-accessory",
    slug: "accessory",
    label: "웨딩소품",
    parentKey: null,
  };
  const ceremony = {
    key: "category:ceremony-supply",
    slug: "ceremony",
    label: "예식 용품",
    parentKey: null,
  };
  const board = {
    key: "subcategory:welcome-board",
    slug: "welcome-board",
    label: "웰컴보드",
    parentKey: "category:wedding-accessory",
  };
  await syncCategories([accessory, ceremony, board]);
  const original = await CategoryModel.findOne({
    key: "subcategory:welcome-board",
  })
    .lean()
    .orFail();
  const newParent = await CategoryModel.findOne({
    key: "category:ceremony-supply",
  }).orFail();
  const product = await seedProduct(
    buildProductInput({ category: "accessory", subCategory: "welcome-board" }),
  );
  expect(await migrateProductCategories()).toEqual({ unmapped: [] });
  const getProduct = () =>
    ProductModel.findById(product._id)
      .select("+subCategoryId +productType")
      .lean()
      .orFail();
  const before = await getProduct();
  expect(before.subCategoryId).toEqual(original._id);
  expect(original.parentId).not.toEqual(newParent._id);
  expect(
    await syncCategories([
      accessory,
      ceremony,
      { ...board, parentKey: "category:ceremony-supply" },
    ]),
  ).toEqual({ orphaned: 0 });
  expect(
    await CategoryModel.findOne({ key: "subcategory:welcome-board" }).lean(),
  ).toEqual({ ...original, parentId: newParent._id });
  expect(await getProduct()).toEqual(before);
  expect(await migrateProductCategories()).toEqual({
    unmapped: [
      {
        productId: product.id,
        category: "accessory",
        subCategory: "welcome-board",
      },
    ],
  });
  expect(await getProduct()).toEqual(before);
});

it("이관을 반복해도 기존 상품 필드와 청첩장 전용 필드를 보존하고 소분류와 유형만 채운다", async () => {
  await syncCategories();
  const wedding = await CategoryModel.findOne({ slug: "wedding" }).orFail();
  const soap = await CategoryModel.findOne({ slug: "soap" }).orFail();
  await CategoryModel.updateOne(
    { key: "category:event-favor" },
    { $set: { slug: "gifts" } },
  );
  await CategoryModel.updateOne(
    { key: "subcategory:soap" },
    { $set: { slug: "soap-bar" } },
  );
  const digital = await MobileInvitationProductModel.create({
    ...buildProductInput({
      category: "mobile-invitation",
      subCategory: "wedding",
    }),
    previewUrl: "https://example.com/preview",
    theme: "midnight",
  });
  const physical = await seedProduct(
    buildProductInput({ category: "favor", subCategory: "soap" }),
  );
  const before = await ProductModel.findById(digital._id).lean().orFail();
  const original = await ProductModel.findById(physical._id).lean().orFail();
  expect(before).toMatchObject({
    category: "mobile-invitation",
    subCategory: "wedding",
    theme: "midnight",
    previewUrl: "https://example.com/preview",
  });
  expect(original).toMatchObject({ category: "favor", subCategory: "soap" });
  for (let run = 0; run < 2; run++) {
    expect(await migrateProductCategories()).toEqual({ unmapped: [] });
    expect(await ProductModel.findById(digital._id).lean()).toEqual(before);
    expect(
      await ProductModel.findById(digital._id)
        .select("+subCategoryId +productType")
        .lean(),
    ).toEqual({
      ...before,
      subCategoryId: wedding._id,
      productType: "mobile-invitation",
    });
    expect(await ProductModel.findById(physical._id).lean()).toEqual(original);
    expect(
      await ProductModel.findById(physical._id)
        .select("+subCategoryId +productType")
        .lean(),
    ).toEqual({
      ...original,
      subCategoryId: soap._id,
      productType: "physical",
    });
  }
});

it("알 수 없는 분류와 잘못된 분류 쌍, 이미 다른 값이 있는 상품은 매번 unmapped로 남기고 변경하지 않는다", async () => {
  await syncCategories();
  const wedding = await CategoryModel.findOne({ slug: "wedding" }).orFail();
  const input = buildProductInput({ category: "favor", subCategory: "soap" });
  const unknown = await seedProduct(input);
  const mismatch = await seedProduct(input);
  // 현재 모델 검증을 통과한 뒤 과거 데이터의 잘못된 분류를 재현한다.
  await ProductModel.collection.updateOne(
    { _id: unknown._id },
    { $set: { subCategory: "retired" } },
  );
  await ProductModel.collection.updateOne(
    { _id: mismatch._id },
    { $set: { subCategory: "wedding" } },
  );
  const wrongType = await seedProduct({
    ...input,
    productType: "mobile-invitation",
  });
  const wrongId = await seedProduct(input);
  await ProductModel.collection.updateOne(
    { _id: wrongId._id },
    { $set: { subCategoryId: wedding._id } },
  );
  const before = await ProductModel.find()
    .select("+subCategoryId +productType")
    .sort("_id")
    .lean();
  for (let run = 0; run < 2; run++) {
    const { unmapped } = await migrateProductCategories();
    expect(unmapped).toEqual([
      { productId: unknown.id, category: "favor", subCategory: "retired" },
      { productId: mismatch.id, category: "favor", subCategory: "wedding" },
      { productId: wrongType.id, category: "favor", subCategory: "soap" },
      { productId: wrongId.id, category: "favor", subCategory: "soap" },
    ]);
    expect(
      await ProductModel.find()
        .select("+subCategoryId +productType")
        .sort("_id")
        .lean(),
    ).toEqual(before);
  }
});

it("문자열로 저장된 소분류 ID는 실제 ID와 값이 같아도 보존하고 미매핑으로 보고한다", async () => {
  await syncCategories();
  const soap = await CategoryModel.findOne({
    key: "subcategory:soap",
  }).orFail();
  const product = await seedProduct({
    ...buildProductInput({ category: "favor", subCategory: "soap" }),
    productType: "physical",
  });
  await ProductModel.collection.updateOne(
    { _id: product._id },
    { $set: { subCategoryId: soap._id.toString() } },
  );
  await expect(migrateProductCategories()).resolves.toMatchObject({
    unmapped: [
      { productId: product.id, category: "favor", subCategory: "soap" },
    ],
  });
  expect(
    await ProductModel.collection.findOne({ _id: product._id }),
  ).toMatchObject({
    subCategoryId: soap._id.toString(),
    productType: "physical",
  });
});
