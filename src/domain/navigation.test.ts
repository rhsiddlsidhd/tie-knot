import { describe, it, expect } from "vitest";
import type { AvailableSubCategory } from "@/domain/product-category";
import {
  buildCategoryNavigationItems,
  buildSortedEntries,
  buildUserNavigationItems,
  findActiveHref,
  isActiveNavigationGroup,
  NAVIGATION_BY_TYPE,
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

describe("buildSortedEntries", () => {
  it("관리자 메뉴는 묶음과 링크를 섞어 정해진 순서로 둔다", () => {
    const { groups, links } = NAVIGATION_BY_TYPE.ADMIN;

    expect(
      buildSortedEntries(groups, links).map(({ kind, label }) => [kind, label]),
    ).toEqual([
      ["link", "대시보드"],
      ["group", "상품 관리"],
      ["group", "프리미엄 기능 관리"],
      ["link", "주문 관리"],
      ["link", "리뷰 관리"],
      ["link", "회원 관리"],
      ["link", "설정"],
    ]);
  });

  it("순서를 정하지 않은 쇼핑 메뉴는 카테고리 뒤에 링크를 둔다", () => {
    const { groups, links } = NAVIGATION_BY_TYPE.MAIN;

    expect(buildSortedEntries(groups, links).map(({ label }) => label)).toEqual(
      ["초대장", "답례품", "웨딩소품", "방명록 굿즈", "예식 용품", "고객 센터"],
    );
  });
});

describe("findActiveHref", () => {
  const hrefs = [
    "/admin",
    "/admin/products",
    "/admin/products/new",
    "/admin/premium-features",
    "/admin/orders",
  ];

  it.each([
    ["/admin", "/admin"],
    ["/admin/products", "/admin/products"],
    ["/admin/products/new", "/admin/products/new"],
    ["/admin/products/product-1/edit", "/admin/products"],
    ["/admin/premium-features/feature-1/products", "/admin/premium-features"],
  ])("%s에서는 가장 길게 일치하는 %s를 고른다", (pathname, href) => {
    expect(findActiveHref(pathname, hrefs)).toBe(href);
  });

  it("휴지통은 상품 목록에서 들어가므로 상품 목록을 고른다", () => {
    expect(findActiveHref("/admin/deleted-products", hrefs)).toBe(
      "/admin/products",
    );
  });

  it("메뉴에 속하지 않는 경로에서는 대시보드를 포함해 아무것도 고르지 않는다", () => {
    expect(findActiveHref("/admin/products-archive", hrefs)).toBeNull();
  });
});
