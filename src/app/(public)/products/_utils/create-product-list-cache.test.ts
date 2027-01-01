import { describe, expect, it } from "vitest";
import { createProductListCache } from "./create-product-list-cache";

describe("createProductListCache", () => {
  it("첫 페이지를 분류의 페이지 캐시 키와 목록 캐시 키에 모두 채운다", () => {
    const initialList = { items: [], nextCursor: "next" };

    const cache = createProductListCache(
      { category: "favor", subCategory: "soap" },
      initialList,
    );

    expect(Object.fromEntries(cache)).toEqual({
      "/api/products?category=favor&subCategory=soap": { data: initialList },
      "$inf$/api/products?category=favor&subCategory=soap": {
        data: [initialList],
      },
    });
  });
});
