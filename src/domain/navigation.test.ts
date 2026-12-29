import { describe, it, expect } from "vitest";
import type { AvailableSubCategory } from "@/domain/product-category";
import {
  buildCategoryNavigationItems,
  buildUserNavigationItems,
  isActiveNavigationGroup,
  resolveActiveNavigationHref,
} from "./navigation";

describe("buildCategoryNavigationItems", () => {
  it("전달된 서브카테고리만 하위 링크로 만들고 전체보기는 두지 않는다", () => {
    const available: AvailableSubCategory[] = [
      { category: "guestbook", subCategory: "stamp" },
    ];

    expect(buildCategoryNavigationItems(available)).toMatchObject([
      {
        submenu: [
          { label: "스탬프", href: "/products/guestbook?subCategory=stamp" },
        ],
      },
    ]);
  });

  it("사용 가능한 서브카테고리가 없는 카테고리는 그룹째 제외한다", () => {
    const available: AvailableSubCategory[] = [
      { category: "guestbook", subCategory: "paper-guestbook" },
    ];

    const labels = buildCategoryNavigationItems(available).map(
      ({ label }) => label,
    );

    expect(labels).toEqual(["방명록 굿즈"]);
  });

  it("빈 목록이면 그룹을 만들지 않는다", () => {
    expect(buildCategoryNavigationItems([])).toEqual([]);
  });

  it("카테고리 순서는 PRODUCT_CATEGORIES 순서를 따른다", () => {
    const available: AvailableSubCategory[] = [
      { category: "guestbook", subCategory: "paper-guestbook" },
      { category: "favor", subCategory: "candle" },
    ];

    const labels = buildCategoryNavigationItems(available).map(
      ({ label }) => label,
    );

    expect(labels).toEqual(["답례품", "방명록 굿즈"]);
  });
});

describe("buildUserNavigationItems", () => {
  it("일반회원에게는 프로필과 주문 정보만 준다", () => {
    expect(
      buildUserNavigationItems("USER").map(({ label, href }) => [label, href]),
    ).toEqual([
      ["프로필", "/my-profile"],
      ["주문 정보", "/my-orders"],
    ]);
  });

  it("관리자에게는 대시보드를 맨 앞에 더한다", () => {
    expect(
      buildUserNavigationItems("ADMIN").map(({ label, href }) => [label, href]),
    ).toEqual([
      ["대시보드", "/admin"],
      ["프로필", "/my-profile"],
      ["주문 정보", "/my-orders"],
    ]);
  });
});

describe("isActiveNavigationGroup", () => {
  const group = {
    id: "guestbook",
    label: "방명록 굿즈",
    submenu: [
      {
        id: "stamp",
        label: "스탬프",
        href: "/products/guestbook?subCategory=stamp",
      },
    ],
  };

  it("하위 링크와 경로가 같으면 쿼리와 무관하게 활성이다", () => {
    expect(isActiveNavigationGroup(group, "/products/guestbook")).toBe(true);
  });

  it("다른 카테고리 경로에서는 활성이 아니다", () => {
    expect(isActiveNavigationGroup(group, "/products/favor")).toBe(false);
  });
});

describe("resolveActiveNavigationHref", () => {
  it("subCategory가 없으면 pathname을 그대로 쓴다", () => {
    expect(resolveActiveNavigationHref("/products/guestbook", null)).toBe(
      "/products/guestbook",
    );
  });

  it("subCategory가 있으면 쿼리를 붙인 href로 만든다", () => {
    expect(resolveActiveNavigationHref("/products/guestbook", "stamp")).toBe(
      "/products/guestbook?subCategory=stamp",
    );
  });
});
