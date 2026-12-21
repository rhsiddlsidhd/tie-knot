import "server-only";
import { CategoryModel } from "./category";
import { afterEach, expect, it, vi } from "vitest";

it("대분류는 부모가 null이고 key, slug와 표시 이름이 필수다", async () => {
  const category = new CategoryModel();
  expect(category.parentId).toBeNull();
  await expect(category.validate()).rejects.toMatchObject({
    errors: {
      key: { kind: "required" },
      slug: { kind: "required" },
      label: { kind: "required" },
    },
  });
});

it("자기 자신을 부모로 지정할 수 없다", async () => {
  const category = new CategoryModel({
    _id: "64b000000000000000000001",
    key: "category:event-favor",
    slug: "favor",
    label: "답례품",
    parentId: "64b000000000000000000001",
  });
  await expect(category.validate()).rejects.toMatchObject({
    errors: { parentId: { kind: "user defined" } },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

it("key에 전역 고유 인덱스를 둔다", () => {
  expect(CategoryModel.schema.indexes()).toContainEqual([
    { key: 1 },
    expect.objectContaining({ unique: true }),
  ]);
});

it("저장된 문서의 key 변경을 거부한다", async () => {
  const category = CategoryModel.hydrate({
    key: "category:event-favor",
    slug: "favor",
    label: "답례품",
  });
  category.key = "category:other";
  await expect(category.validate()).rejects.toThrow(/immutable/);
  expect(category.key).toBe("category:event-favor");
});

it("갱신 쿼리에서 key를 바꾸면 거부한다", async () => {
  vi.spyOn(CategoryModel.collection, "updateOne").mockResolvedValue({
    acknowledged: true,
    matchedCount: 1,
    modifiedCount: 1,
    upsertedCount: 0,
    upsertedId: null,
  });
  await expect(
    CategoryModel.updateOne(
      { slug: "favor" },
      { $set: { key: "category:other" } },
    ),
  ).rejects.toThrow(/immutable/);
});

const replacement = { key: "category:other", slug: "favor", label: "답례품" };
const filter = { slug: "favor" };
const pipeline = [{ $set: { key: "category:other" } }];

it.each([
  ["replaceOne", () => CategoryModel.replaceOne(filter, replacement)],
  [
    "findOneAndReplace",
    () => CategoryModel.findOneAndReplace(filter, replacement),
  ],
  ["updateOne", () => CategoryModel.updateOne(filter, pipeline)],
  ["updateMany", () => CategoryModel.updateMany(filter, pipeline)],
  ["findOneAndUpdate", () => CategoryModel.findOneAndUpdate(filter, pipeline)],
] as const)(
  "%s로 문서 교체나 파이프라인을 사용해 key를 바꾸면 거부한다",
  async (_, update) => {
    const result = {
      acknowledged: true,
      matchedCount: 1,
      modifiedCount: 1,
      upsertedCount: 0,
      upsertedId: null,
    };
    vi.spyOn(CategoryModel.collection, "replaceOne").mockResolvedValue(result);
    vi.spyOn(CategoryModel.collection, "findOneAndReplace").mockResolvedValue(
      null,
    );
    vi.spyOn(CategoryModel.collection, "updateOne").mockResolvedValue(result);
    vi.spyOn(CategoryModel.collection, "updateMany").mockResolvedValue(result);
    vi.spyOn(CategoryModel.collection, "findOneAndUpdate").mockResolvedValue(
      null,
    );
    await expect(update().exec()).rejects.toThrow(/immutable/);
  },
);

it("overwriteImmutable 옵션을 켜도 key 변경을 거부한다", async () => {
  vi.spyOn(CategoryModel.collection, "updateOne").mockRejectedValue(
    new Error("컬렉션에 key 변경 전달"),
  );
  await expect(
    CategoryModel.updateOne(
      filter,
      { $set: { key: "category:other" } },
      { overwriteImmutable: true },
    ),
  ).rejects.toThrow(/immutable/);
});

it("$rename으로 다른 필드를 key로 바꾸면 거부한다", async () => {
  vi.spyOn(CategoryModel.collection, "updateMany").mockRejectedValue(
    new Error("컬렉션에 이름 변경 전달"),
  );
  await expect(
    CategoryModel.updateMany(filter, { $rename: { label: "key" } }),
  ).rejects.toThrow(/immutable/);
});

it.each([
  [
    "문서 교체",
    { replaceOne: { filter, replacement: { ...replacement, parentId: null } } },
  ],
  ["파이프라인", { updateMany: { filter, update: pipeline } }],
  [
    "key 변경",
    {
      updateOne: {
        filter,
        update: { $set: { key: "category:other" } },
        overwriteImmutable: true,
      },
    },
  ],
  ["key 삭제", { updateMany: { filter, update: { $unset: { key: 1 } } } }],
  [
    "key로 이름 변경",
    { updateMany: { filter, update: { $rename: { label: "key" } } } },
  ],
] as const)(
  "bulkWrite에서 %s 시 전체 쓰기를 거부한다",
  async (_, operation) => {
    vi.spyOn(CategoryModel.collection, "bulkWrite").mockRejectedValue(
      new Error("컬렉션에 일괄 쓰기 전달"),
    );
    await expect(
      CategoryModel.bulkWrite(
        [
          { updateOne: { filter, update: { $set: { label: "수정" } } } },
          operation,
        ],
        { strict: false },
      ),
    ).rejects.toThrow(/immutable/);
  },
);
