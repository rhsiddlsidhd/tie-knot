import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ searchParams: new URLSearchParams() }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => navigation.searchParams,
}));

import { useOffsetListKey } from "./useOffsetListKey";

const SORT_KEYS = ["createdAt", "rating"] as const;

const PARAMS = { status: ["active", "hidden"] } as const;

const renderKey = () =>
  renderHook(() =>
    useOffsetListKey({
      endpoint: "/api/admin/reviews",
      sortKeys: SORT_KEYS,
      params: PARAMS,
    }),
  ).result.current;

describe("useOffsetListKey", () => {
  beforeEach(() => {
    navigation.searchParams = new URLSearchParams();
  });

  it("URL이 비어 있으면 첫 페이지 key를 돌려준다", () => {
    expect(renderKey()).toBe("/api/admin/reviews?page=1");
  });

  it("정해진 순서로 빈 값을 제외한 key를 돌려준다", () => {
    navigation.searchParams = new URLSearchParams(
      "direction=asc&q=웨딩 카드&page=3&sort=rating&unused=x",
    );

    expect(renderKey()).toBe(
      "/api/admin/reviews?page=3&q=%EC%9B%A8%EB%94%A9+%EC%B9%B4%EB%93%9C&sort=rating&direction=asc",
    );
  });

  it("허용되지 않은 정렬 값은 key에서 뺀다", () => {
    navigation.searchParams = new URLSearchParams("sort=name&direction=asc");

    expect(renderKey()).toBe("/api/admin/reviews?page=1");
  });

  it("허용된 필터 값만 key에 싣는다", () => {
    navigation.searchParams = new URLSearchParams("status=active");
    expect(renderKey()).toBe("/api/admin/reviews?page=1&status=active");

    navigation.searchParams = new URLSearchParams("status=deleted");
    expect(renderKey()).toBe("/api/admin/reviews?page=1");
  });
});
