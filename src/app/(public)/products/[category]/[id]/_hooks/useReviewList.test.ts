import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TestSWR } from "@test/support/setup/test-swr";

import { useReviewList } from "./useReviewList";

vi.mock("next/navigation", async () => ({
  useSearchParams: (await import("@test/support/setup/use-url-search-params"))
    .useUrlSearchParams,
}));
// 응답 처리는 ReviewsSection.integration이 확인한다. 여기서는 주소만 본다.
vi.mock("@/client/fetcher", () => ({
  fetcher: () => new Promise(() => {}),
}));

const renderReviewList = (url: string) => {
  window.history.replaceState(null, "", url);
  return renderHook(() => useReviewList("p1"), { wrapper: TestSWR });
};

const readUrl = () => window.location.search + window.location.hash;

describe("useReviewList", () => {
  it("모르는 정렬 값이면 최신순으로 다룬다", () => {
    const { result } = renderReviewList("/products/favor/p1?sort=POPULAR");

    expect(result.current.sort).toBe("LATEST");
  });

  it("정렬을 바꿔도 다른 쿼리와 해시를 남긴다", () => {
    const { result } = renderReviewList(
      "/products/favor/p1?utm_source=share#reviews",
    );

    act(() => result.current.setSort("RATING_HIGH"));

    expect(readUrl()).toBe("?utm_source=share&sort=RATING_HIGH#reviews");
    expect(result.current.sort).toBe("RATING_HIGH");
  });

  it("최신순으로 바꾸면 sort만 지우고 다른 쿼리와 해시를 남긴다", () => {
    const { result } = renderReviewList(
      "/products/favor/p1?sort=RATING_LOW&utm_source=share#reviews",
    );

    act(() => result.current.setSort("LATEST"));

    expect(readUrl()).toBe("?utm_source=share#reviews");
    expect(result.current.sort).toBe("LATEST");
  });
});
