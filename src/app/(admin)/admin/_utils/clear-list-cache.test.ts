import { cache } from "swr/_internal";
import { afterEach, describe, expect, it } from "vitest";

import { clearListCache } from "./clear-list-cache";

// useSWR로 조회한 항목에는 원래 키(_k)가 함께 저장되고, SWR은 이 값으로 비울 항목을 찾는다.
const cacheList = (key: string, data: string) => {
  const entry = { data, _k: key };
  cache.set(key, entry);
};

describe("clearListCache", () => {
  afterEach(() => {
    for (const key of [...cache.keys()]) cache.delete(key);
  });

  it("검색·정렬·페이지와 관계없이 그 목록의 캐시를 모두 비운다", () => {
    cacheList("/api/admin/products?page=1", "첫 페이지");
    cacheList("/api/admin/products?page=2&q=캔들", "검색 결과");

    clearListCache("/api/admin/products");

    expect(cache.get("/api/admin/products?page=1")?.data).toBeUndefined();
    expect(
      cache.get("/api/admin/products?page=2&q=캔들")?.data,
    ).toBeUndefined();
  });

  it("다른 목록과 하위 주소의 캐시는 그대로 둔다", () => {
    cacheList("/api/admin/users?page=1", "회원 목록");
    cacheList("/api/admin/products/1/features?page=1", "하위 목록");

    clearListCache("/api/admin/products");

    expect(cache.get("/api/admin/users?page=1")?.data).toBe("회원 목록");
    expect(cache.get("/api/admin/products/1/features?page=1")?.data).toBe(
      "하위 목록",
    );
  });
});
