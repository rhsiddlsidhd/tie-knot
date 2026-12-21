import "server-only";
import { CategoryModel } from "@/server/db/category";
import { ProductModel } from "@/server/db/product";
import {
  migrateProductCategories,
  syncCategories,
  resolveProductClassification,
} from "./category";
import { afterEach, expect, it, vi } from "vitest";
import { Readable } from "node:stream";
import { Types, Query, type Cursor, type mongo } from "mongoose";

vi.mock("@/server/db/connect", () => ({
  dbConnect: async () => ({
    connection: { transaction: (work: () => Promise<unknown>) => work() },
  }),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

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

function stubCategorySync() {
  vi.spyOn(CategoryModel, "init").mockResolvedValue(new CategoryModel());
  vi.spyOn(CategoryModel.collection, "findOneAndUpdate").mockImplementation(
    async (filter) => {
      if (filter.key === "category:wedding-accessory")
        return {
          _id: new Types.ObjectId("64d000000000000000000001"),
          parentId: null,
        };
      if (filter.key === "category:ceremony-supply")
        return {
          _id: new Types.ObjectId("64d000000000000000000002"),
          parentId: null,
        };
      return null;
    },
  );
  const write = vi
    .spyOn(CategoryModel.collection, "updateOne")
    .mockResolvedValue({
      acknowledged: true,
      matchedCount: 1,
      modifiedCount: 0,
      upsertedCount: 0,
      upsertedId: null,
    });
  vi.spyOn(CategoryModel.collection, "countDocuments").mockImplementation(
    async (filter) => {
      const keys = filter?.key?.$nin ?? [];
      return [
        "category:wedding-accessory",
        "category:ceremony-supply",
        "subcategory:welcome-board",
        "category:retired",
      ].filter((key) => !keys.includes(key)).length;
    },
  );
  return write;
}

it("대분류보다 먼저 선언된 소분류도 키로 갱신하고 DB의 부모 ID를 저장한다", async () => {
  const write = stubCategorySync();
  await syncCategories([board, accessory, ceremony]);
  expect(write.mock.calls[0]?.[0]).toEqual({
    key: "subcategory:welcome-board",
  });
  expect(write.mock.calls[0]?.[1]).toMatchObject({
    $set: {
      slug: "welcome-board",
      label: "웰컴보드",
      parentId: new Types.ObjectId("64d000000000000000000001"),
    },
  });
  expect(write.mock.calls[0]?.[2]).toMatchObject({ upsert: true });
});

it("웰컴보드를 예식 용품으로 옮기면 같은 키에 새 부모의 ID를 저장한다", async () => {
  const write = stubCategorySync();
  await syncCategories([accessory, ceremony, board]);
  await syncCategories([
    accessory,
    ceremony,
    { ...board, parentKey: "category:ceremony-supply" },
  ]);
  expect(write.mock.calls[1]?.[0]).toEqual({
    key: "subcategory:welcome-board",
  });
  expect(write.mock.calls[1]?.[1]).toMatchObject({
    $set: { parentId: new Types.ObjectId("64d000000000000000000002") },
  });
});

it("동기화 결과에 정의 밖의 키를 가진 분류 수를 반환한다", async () => {
  stubCategorySync();
  await expect(syncCategories([accessory, ceremony, board])).resolves.toEqual({
    orphaned: 1,
  });
});

it.each(["category:missing", "subcategory:welcome-board"])(
  "대분류가 아닌 부모 키 %s를 지정하면 동기화를 중단한다",
  async (parentKey) => {
    stubCategorySync();
    await expect(
      syncCategories([
        accessory,
        board,
        { key: "subcategory:other", slug: "other", label: "기타", parentKey },
      ]),
    ).rejects.toThrow(parentKey);
  },
);

it("한 목록 안에 같은 키가 두 번 나오면 동기화를 거부한다", async () => {
  stubCategorySync();
  await expect(
    syncCategories([accessory, board, { ...board, slug: "other" }]),
  ).rejects.toThrow("subcategory:welcome-board");
});

const categories = [
  {
    _id: new Types.ObjectId("64b000000000000000000001"),
    key: "category:event-favor",
    slug: "renamed-favor",
    parentId: null,
  },
  {
    _id: new Types.ObjectId("64b000000000000000000002"),
    key: "subcategory:soap",
    slug: "renamed-soap",
    parentId: new Types.ObjectId("64b000000000000000000001"),
  },
  {
    _id: new Types.ObjectId("64b000000000000000000003"),
    key: "category:mobile-invitation",
    slug: "renamed-mobile-invitation",
    parentId: null,
  },
  {
    _id: new Types.ObjectId("64b000000000000000000004"),
    key: "subcategory:wedding",
    slug: "renamed-wedding",
    parentId: new Types.ObjectId("64b000000000000000000003"),
  },
] as const;

it("등록된 대분류와 소분류 쌍에서 소분류 ID와 배송 유형을 결정한다", () => {
  expect(
    resolveProductClassification(
      { category: "favor", subCategory: "soap" },
      categories,
    ),
  ).toEqual({
    subCategoryId: new Types.ObjectId("64b000000000000000000002"),
    productType: "physical",
  });
  expect(
    resolveProductClassification(
      { category: "mobile-invitation", subCategory: "wedding" },
      categories,
    ),
  ).toEqual({
    subCategoryId: new Types.ObjectId("64b000000000000000000004"),
    productType: "mobile-invitation",
  });
});

it.each([
  ["category:other", "subcategory:soap"],
  ["category:event-favor", "subcategory:other"],
])(
  "기존 슬러그가 같아도 키가 다른 %s, %s 쌍은 이관하지 않는다",
  (rootKey, childKey) => {
    const sameSlugs = [
      { ...categories[0], slug: "favor", key: rootKey },
      { ...categories[1], slug: "soap", key: childKey },
    ];
    expect(
      resolveProductClassification(
        { category: "favor", subCategory: "soap" },
        sameSlugs,
      ),
    ).toBeNull();
  },
);

it.each([
  [
    "accessory",
    "welcome-board",
    "category:wedding-accessory",
    "subcategory:welcome-board",
  ],
  ["ceremony", "vow-book", "category:ceremony-supply", "subcategory:vow-book"],
  ["guestbook", "stamp", "category:guestbook", "subcategory:stamp"],
] as const)(
  "기존 %s, %s 조합을 키로 해석해 DB의 소분류 ID를 반환한다",
  (category, subCategory, rootKey, childKey) => {
    expect(
      resolveProductClassification({ category, subCategory }, [
        { ...categories[0], key: rootKey },
        { ...categories[1], key: childKey },
      ]),
    ).toEqual({
      subCategoryId: new Types.ObjectId("64b000000000000000000002"),
      productType: "physical",
    });
  },
);

it("코드와 DB 양쪽에 같은 분류 쌍이 없으면 이관 대상에서 제외한다", () => {
  const unexpected = { ...categories[1], key: "subcategory:wedding" };
  expect(
    resolveProductClassification(
      { category: "favor", subCategory: "wedding" },
      [categories[0], unexpected],
    ),
  ).toBeNull();
  expect(
    resolveProductClassification(
      { category: "favor", subCategory: "candle" },
      categories,
    ),
  ).toBeNull();
  expect(
    resolveProductClassification({ category: "favor", subCategory: "soap" }, [
      { ...categories[1], parentId: categories[2]._id },
      categories[0],
    ]),
  ).toBeNull();
});

it("기존 값이 충돌하면 제외하고 일치하는 부분 이관은 이어서 채운다", () => {
  const product = { category: "favor", subCategory: "soap" } as const;
  expect(
    resolveProductClassification(
      { ...product, productType: "mobile-invitation" },
      categories,
    ),
  ).toBeNull();
  expect(
    resolveProductClassification(
      {
        ...product,
        subCategoryId: new Types.ObjectId("64b000000000000000000004"),
      },
      categories,
    ),
  ).toBeNull();
  expect(
    resolveProductClassification(
      { ...product, productType: "physical" },
      categories,
    ),
  ).toEqual({
    subCategoryId: new Types.ObjectId("64b000000000000000000002"),
    productType: "physical",
  });
});

it("백필 도중 편집되어 갱신 조건에서 벗어난 상품만 미매핑으로 보고한다", async () => {
  const products = [
    {
      _id: new Types.ObjectId("64c000000000000000000001"),
      category: "favor",
      subCategory: "soap",
    },
    {
      _id: new Types.ObjectId("64c000000000000000000002"),
      category: "favor",
      subCategory: "soap",
    },
  ];
  vi.spyOn(CategoryModel.collection, "find").mockReturnValue({
    toArray: async () => [...categories],
  } as mongo.FindCursor);
  vi.spyOn(Query.prototype, "cursor").mockReturnValue(
    Readable.from(products) as Cursor,
  );
  const result = {
    acknowledged: true,
    matchedCount: 1,
    modifiedCount: 1,
    upsertedCount: 0,
    upsertedId: null,
  };
  vi.spyOn(ProductModel.collection, "updateOne")
    .mockResolvedValueOnce({ ...result, matchedCount: 0, modifiedCount: 0 })
    .mockResolvedValueOnce(result);

  await expect(migrateProductCategories()).resolves.toEqual({
    unmapped: [
      {
        productId: "64c000000000000000000001",
        category: "favor",
        subCategory: "soap",
      },
    ],
  });
});

it("소분류 ID가 같은 값의 문자열이면 이관 완료 대신 미매핑으로 보고한다", async () => {
  const product = {
    _id: new Types.ObjectId("64c000000000000000000001"),
    category: "favor",
    subCategory: "soap",
    subCategoryId: "64b000000000000000000002",
    productType: "physical",
  };
  vi.spyOn(CategoryModel.collection, "find").mockReturnValue({
    toArray: async () => [...categories],
  } as mongo.FindCursor);
  vi.spyOn(Query.prototype, "cursor").mockReturnValue(
    Readable.from([product]) as Cursor,
  );
  await expect(migrateProductCategories()).resolves.toMatchObject({
    unmapped: [
      {
        productId: "64c000000000000000000001",
        category: "favor",
        subCategory: "soap",
      },
    ],
  });
});

it("상품 갱신 중 실패하면 완료 건수와 미매핑을 보고하고 재실행 시 남은 상품을 채운다", async () => {
  const input = { category: "favor", subCategory: "soap" };
  const first = {
    ...input,
    _id: new Types.ObjectId("64c000000000000000000001"),
  };
  const invalid = {
    ...input,
    _id: new Types.ObjectId("64c000000000000000000002"),
    subCategory: "retired",
  };
  const last = {
    ...input,
    _id: new Types.ObjectId("64c000000000000000000003"),
  };
  vi.spyOn(CategoryModel.collection, "find").mockReturnValue({
    toArray: async () => [...categories],
  } as mongo.FindCursor);
  vi.spyOn(Query.prototype, "cursor").mockImplementation(
    () => Readable.from([first, invalid, last]) as Cursor,
  );
  let shouldFail = true;
  vi.spyOn(ProductModel.collection, "updateOne").mockImplementation(
    async (filter, update) => {
      const product = [first, last].find(
        ({ _id }) => _id.toString() === filter._id?.toString(),
      );
      if (!product) throw new Error("알 수 없는 상품");
      if (product === last && shouldFail) throw new Error("갱신 실패");
      if (!Array.isArray(update)) Object.assign(product, update.$set);
      return {
        acknowledged: true,
        matchedCount: 1,
        modifiedCount: 1,
        upsertedCount: 0,
        upsertedId: null,
      };
    },
  );
  const unmapped = [
    {
      productId: "64c000000000000000000002",
      category: "favor",
      subCategory: "retired",
    },
  ];
  await expect(migrateProductCategories()).rejects.toMatchObject({
    partial: {
      processed: 2,
      changed: 1,
      failedProductId: "64c000000000000000000003",
      unmapped,
    },
  });
  const classification = {
    subCategoryId: new Types.ObjectId("64b000000000000000000002"),
    productType: "physical",
  };
  expect(first).toMatchObject(classification);
  expect(last).not.toHaveProperty("subCategoryId");
  shouldFail = false;
  await expect(migrateProductCategories()).resolves.toEqual({ unmapped });
  expect(first).toMatchObject(classification);
  expect(last).toMatchObject(classification);
});

it("다음 상품을 읽다 실패하면 직전 상품을 실패 ID로 보고하지 않는다", async () => {
  vi.spyOn(CategoryModel.collection, "find").mockReturnValue({
    toArray: async () => [...categories],
  } as mongo.FindCursor);
  async function* products() {
    yield {
      _id: new Types.ObjectId("64c000000000000000000001"),
      category: "favor",
      subCategory: "soap",
      subCategoryId: categories[1]._id,
      productType: "physical",
    };
    throw new Error("커서 실패");
  }
  vi.spyOn(Query.prototype, "cursor").mockReturnValue(
    Readable.from(products()) as Cursor,
  );
  await expect(migrateProductCategories()).rejects.toMatchObject({
    partial: { processed: 1, changed: 0, failedProductId: null, unmapped: [] },
  });
});
