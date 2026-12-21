import "server-only";
import { CategoryModel } from "./category";
import { ProductModel } from "./product";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { afterAll, beforeEach, expect, it } from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { clearCollections } from "@test/support/setup/clear-collections";

beforeEach(async () => {
  await dbConnect();
  await clearCollections();
});

afterAll(async () => {
  await mongoose.disconnect();
});

const createFavor = () =>
  CategoryModel.create({
    key: "category:event-favor",
    slug: "favor",
    label: "답례품",
  });
const createCeremony = () =>
  CategoryModel.create({
    key: "category:ceremony-supply",
    slug: "ceremony",
    label: "예식 용품",
  });
const createSoap = (
  parentId: mongoose.Types.ObjectId,
  key = "subcategory:soap",
) => CategoryModel.create({ key, slug: "soap", label: "비누", parentId });

it("소분류를 부모로 지정하면 거부한다", async () => {
  const parent = await createFavor();
  const child = await createSoap(parent._id);
  await expect(
    CategoryModel.create({
      key: "subcategory:gift",
      slug: "gift",
      label: "선물",
      parentId: child._id,
    }),
  ).rejects.toMatchObject({ errors: { parentId: { kind: "user defined" } } });
});

it("존재하지 않는 분류를 부모로 지정하면 거부한다", async () => {
  await expect(
    CategoryModel.create({
      key: "subcategory:gift",
      slug: "gift",
      label: "선물",
      parentId: "64b000000000000000000003",
    }),
  ).rejects.toMatchObject({ errors: { parentId: { kind: "user defined" } } });
});

it("자기 자신을 부모로 지정해 저장하면 거부한다", async () => {
  const parent = await createFavor();
  parent.parentId = parent._id;
  await expect(parent.save()).rejects.toMatchObject({
    errors: { parentId: { kind: "user defined" } },
  });
});

it("자식이 있는 대분류를 소분류로 바꾸면 거부한다", async () => {
  const parent = await createFavor();
  const other = await createCeremony();
  await createSoap(parent._id);
  await expect(
    CategoryModel.updateOne(
      { _id: parent._id },
      { $set: { parentId: other._id } },
    ),
  ).rejects.toMatchObject({ errors: { parentId: { kind: "user defined" } } });
});

it("대분류끼리 같은 slug를 사용하면 거부한다", async () => {
  await CategoryModel.init();
  await createFavor();
  await expect(
    CategoryModel.create({
      key: "category:gift",
      slug: "favor",
      label: "선물",
    }),
  ).rejects.toMatchObject({ code: 11000 });
});

it("부모가 다르면 같은 소분류 slug를 허용한다", async () => {
  await CategoryModel.init();
  const parent = await createFavor();
  const other = await createCeremony();
  await createSoap(parent._id);
  await expect(
    createSoap(other._id, "subcategory:other-soap"),
  ).resolves.toMatchObject({
    slug: "soap",
    parentId: other._id,
  });
});

it("부모가 같으면 중복된 소분류 slug를 거부한다", async () => {
  await CategoryModel.init();
  const parent = await createFavor();
  await createSoap(parent._id);
  await expect(
    createSoap(parent._id, "subcategory:other-soap"),
  ).rejects.toMatchObject({ code: 11000 });
});

it("상품은 대분류를 소분류 ID로 저장할 수 없다", async () => {
  const parent = await createFavor();
  await expect(
    new ProductModel({
      ...buildProductInput({ category: "favor", subCategory: "soap" }),
      subCategoryId: parent._id,
    }).validate(),
  ).rejects.toMatchObject({
    errors: { subCategoryId: { kind: "user defined" } },
  });
});

it("상품 문서의 대분류와 부모가 다른 소분류 ID는 거부한다", async () => {
  const parent = await createFavor();
  const child = await createSoap(parent._id);
  await expect(
    new ProductModel({
      ...buildProductInput(),
      subCategoryId: child._id,
    }).validate(),
  ).rejects.toMatchObject({
    errors: { subCategoryId: { kind: "user defined" } },
  });
});

it("소분류 ID만 갱신할 때 기존 상품 대분류와 부모가 다르면 거부한다", async () => {
  const parent = await createFavor();
  const child = await createSoap(parent._id);
  const product = await ProductModel.create(buildProductInput());
  await expect(
    ProductModel.updateOne(
      { _id: product._id },
      { $set: { subCategoryId: child._id } },
    ),
  ).rejects.toMatchObject({
    errors: { subCategoryId: { kind: "user defined" } },
  });
});

it("부모와 slug가 모두 달라도 같은 key는 등록할 수 없다", async () => {
  await CategoryModel.init();
  const parent = await createFavor();
  const other = await createCeremony();
  await createSoap(parent._id);
  await expect(
    CategoryModel.create({
      key: "subcategory:soap",
      slug: "other-soap",
      label: "다른 비누",
      parentId: other._id,
    }),
  ).rejects.toMatchObject({ code: 11000, keyPattern: { key: 1 } });
});

it("저장 후 key를 변경하면 거부하고 원래 값을 유지한다", async () => {
  const parent = await createFavor();
  await expect(
    CategoryModel.updateOne(
      { _id: parent._id },
      { $set: { key: "category:other" } },
    ),
  ).rejects.toThrow(/immutable/);
  expect(await CategoryModel.findById(parent._id).lean()).toMatchObject({
    key: "category:event-favor",
  });
});

it.each([
  "replaceOne",
  "findOneAndReplace",
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
] as const)(
  "%s로 교체하거나 파이프라인을 실행하면 거부하고 기존 key를 유지한다",
  async (method) => {
    const parent = await createFavor();
    const filter = { _id: parent._id };
    const changed = { key: "category:other", slug: "favor", label: "답례품" };
    const pipeline = [{ $set: changed }];
    const queries = {
      replaceOne: () => CategoryModel.replaceOne(filter, changed),
      findOneAndReplace: () => CategoryModel.findOneAndReplace(filter, changed),
      updateOne: () => CategoryModel.updateOne(filter, pipeline),
      updateMany: () => CategoryModel.updateMany(filter, pipeline),
      findOneAndUpdate: () => CategoryModel.findOneAndUpdate(filter, pipeline),
    };
    await expect(queries[method]().exec()).rejects.toThrow(/immutable/);
    expect(await CategoryModel.findById(parent._id).lean()).toMatchObject({
      key: "category:event-favor",
    });
  },
);
