import { describe, expect, it } from "vitest";

import { buildReviewListUrl, createReviewListCache } from "./review-list";

describe("buildReviewListUrl", () => {
  it("최신순이면 sort 없이 상품의 리뷰 주소를 만든다", () => {
    expect(buildReviewListUrl({ productId: "p1", sort: "LATEST" })).toBe(
      "/api/products/p1/reviews",
    );
  });

  it("최신순의 다음 페이지에는 커서만 넣는다", () => {
    expect(
      buildReviewListUrl({ productId: "p1", sort: "LATEST", cursor: "c1" }),
    ).toBe("/api/products/p1/reviews?cursor=c1");
  });

  it("다른 정렬이면 sort를 넣는다", () => {
    expect(buildReviewListUrl({ productId: "p1", sort: "RATING_HIGH" })).toBe(
      "/api/products/p1/reviews?sort=RATING_HIGH",
    );
  });

  it("다른 정렬의 다음 페이지에는 sort와 커서를 넣는다", () => {
    expect(
      buildReviewListUrl({
        productId: "p1",
        sort: "RATING_LOW",
        cursor: "c1",
      }),
    ).toBe("/api/products/p1/reviews?sort=RATING_LOW&cursor=c1");
  });
});

describe("createReviewListCache", () => {
  it("최신순의 페이지 키와 목록 키를 첫 리뷰로 채운다", () => {
    const firstReviews = { items: [], nextCursor: "c1" };

    const cache = createReviewListCache("p1", firstReviews);

    expect(Object.fromEntries(cache)).toEqual({
      "/api/products/p1/reviews": { data: firstReviews },
      "$inf$/api/products/p1/reviews": { data: [firstReviews] },
    });
  });
});
