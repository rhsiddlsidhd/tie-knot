import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", async () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: (await import("@test/support/setup/use-url-search-params"))
    .useUrlSearchParams,
}));

import { ProductFilters } from "./ProductFilters";
import { useProductListQuery } from "../_hooks/useProductListQuery";
import { DEFAULT_QUERY } from "../_utils/product-list-query";
import type { ComponentProps } from "react";

// 목록이 연결하는 것처럼 주소의 조건을 props로 넘긴다.
const UrlProductFilters = (
  props: Omit<ComponentProps<typeof ProductFilters>, "query" | "onQueryChange">,
) => {
  const { query, setQuery } = useProductListQuery();
  return <ProductFilters {...props} query={query} onQueryChange={setQuery} />;
};

const renderedControls = () => [
  screen.getByRole("searchbox", { name: "상품 검색" }),
  screen.getByRole("button", { name: "추천순" }),
  screen.getByRole("button", { name: "상세 필터" }),
];

const openUrl = (url: string) => window.history.replaceState(null, "", url);

describe("ProductFilters", () => {
  beforeEach(() => {
    pushMock.mockClear();
    openUrl("/products/favor");
  });

  it("주소가 아니라 받은 조건을 보여준다", () => {
    openUrl("/products/favor?q=비누&sort=LATEST");
    render(
      <ProductFilters
        category="favor"
        subCategory="all"
        query={{ q: "캔들", sort: "PRICE_LOW", price: "ALL" }}
        onQueryChange={() => {}}
      />,
    );

    expect(screen.getByRole("searchbox", { name: "상품 검색" })).toHaveValue(
      "캔들",
    );
    expect(
      screen.getByRole("button", { name: "낮은 가격순" }),
    ).toBeInTheDocument();
  });

  it("onQueryChange가 없으면 검색, 소분류, 정렬, 상세 필터가 입력을 받지 않는다", () => {
    render(
      <ProductFilters
        category="favor"
        subCategory="all"
        query={DEFAULT_QUERY}
      />,
    );

    for (const control of [
      ...renderedControls(),
      screen.getByRole("button", { name: "비누" }),
    ]) {
      expect(control.closest("[inert]")).not.toBeNull();
    }
  });

  it("isSearchable을 생략하면 검색창을 보여주고 상품 검색 링크는 없다", () => {
    render(<UrlProductFilters subCategory="all" />);

    expect(
      screen.getByRole("searchbox", { name: "상품 검색" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "상품 검색" }),
    ).not.toBeInTheDocument();
  });

  it("isSearchable이 false면 검색창 대신 상품 검색 링크를 보여주고 정렬과 상세 필터는 남긴다", () => {
    render(<UrlProductFilters subCategory="all" isSearchable={false} />);

    expect(screen.getByRole("link", { name: "상품 검색" })).toHaveAttribute(
      "href",
      "/products/search",
    );
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "추천순" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "상세 필터" }),
    ).toBeInTheDocument();
  });

  it("onQueryChange가 없어도 대분류 링크와 상품 검색 링크는 inert 밖에 있고 정렬과 상세 필터는 안에 있다", () => {
    render(
      <ProductFilters
        subCategory="all"
        availableCategories={["favor"]}
        query={DEFAULT_QUERY}
        isSearchable={false}
      />,
    );

    for (const name of ["답례품", "상품 검색"]) {
      expect(screen.getByRole("link", { name }).closest("[inert]")).toBeNull();
    }
    for (const name of ["추천순", "상세 필터"]) {
      expect(
        screen.getByRole("button", { name }).closest("[inert]"),
      ).not.toBeNull();
    }
  });

  it("onQueryChange가 있으면 필터가 입력을 받는다", () => {
    render(<UrlProductFilters category="favor" subCategory="all" />);

    for (const control of renderedControls()) {
      expect(control.closest("[inert]")).toBeNull();
    }
  });

  it("주소의 조건을 입력과 버튼에 보여준다", async () => {
    openUrl("/products/favor?q=캔들&sort=PRICE_LOW&price=10k-30k");
    render(<UrlProductFilters category="favor" subCategory="all" />);

    expect(screen.getByRole("searchbox", { name: "상품 검색" })).toHaveValue(
      "캔들",
    );
    expect(
      screen.getByRole("button", { name: "낮은 가격순" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "1만원 이상 3만원 미만" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("검색어를 입력하면 주소에 쓴다", async () => {
    render(<UrlProductFilters category="favor" subCategory="all" />);

    await userEvent.type(
      screen.getByRole("searchbox", { name: "상품 검색" }),
      "비누",
    );

    await waitFor(() =>
      expect(decodeURIComponent(window.location.search)).toBe("?q=비누"),
    );
  });

  it("검색어를 입력하자마자 소분류를 눌러도 검색어를 가져간다", async () => {
    const user = userEvent.setup();
    render(<UrlProductFilters category="favor" subCategory="all" />);

    await user.type(
      screen.getByRole("searchbox", { name: "상품 검색" }),
      "abc",
    );
    await user.click(screen.getByRole("button", { name: "비누" }));

    expect(pushMock).toHaveBeenCalledWith("/products/favor/sub/soap?q=abc");
  });

  it("정렬 메뉴에는 '모두'가 없고 고른 정렬을 주소에 쓴다", async () => {
    const user = userEvent.setup();
    render(<UrlProductFilters category="favor" subCategory="all" />);

    await user.click(screen.getByRole("button", { name: "추천순" }));
    const menu = await screen.findByRole("menu");
    expect(
      within(menu)
        .getAllByRole("menuitemradio")
        .map((item) => item.textContent),
    ).toEqual(["추천순", "인기순", "최신순", "낮은 가격순", "높은 가격순"]);
    expect(
      within(menu).getByRole("menuitemradio", { name: "추천순" }),
    ).toBeChecked();
    await user.click(
      within(menu).getByRole("menuitemradio", { name: "인기순" }),
    );

    expect(window.location.search).toBe("?sort=POPULAR");
  });

  it("가격대를 고르면 주소에 쓰고 필터 초기화는 가격대만 지운다", async () => {
    const user = userEvent.setup();
    openUrl("/products/favor?q=a");
    render(<UrlProductFilters category="favor" subCategory="all" />);

    await user.click(screen.getByRole("button", { name: "상세 필터" }));
    await user.click(screen.getByRole("button", { name: "5만원 이상" }));
    expect(window.location.search).toBe("?q=a&price=OVER-50k");

    await user.click(screen.getByRole("button", { name: "필터 초기화" }));
    expect(window.location.search).toBe("?q=a");
  });

  it("가격대를 골라 둔 주소로 열면 상세 필터를 펼친 채 시작한다", () => {
    openUrl("/products/favor/sub/soap?price=UNDER-10k");
    render(<UrlProductFilters category="favor" subCategory="soap" />);

    expect(
      screen.getByRole("button", { name: "필터 초기화" }),
    ).toBeInTheDocument();
  });

  it.each(["", "?price=ALL", "?q=a&sort=LATEST"])(
    "가격대를 고르지 않은 주소(%j)로 열면 상세 필터를 접은 채 시작한다",
    (search) => {
      openUrl(`/products/favor${search}`);
      render(<UrlProductFilters category="favor" subCategory="all" />);

      expect(
        screen.queryByRole("button", { name: "필터 초기화" }),
      ).not.toBeInTheDocument();
    },
  );

  it.each([
    {
      name: "비누",
      href: "/products/favor/sub/soap?q=a&sort=LATEST&price=UNDER-10k",
    },
    { name: "전체", href: "/products/favor?q=a&sort=LATEST&price=UNDER-10k" },
  ])(
    "$name 소분류로 옮길 때 검색어, 정렬, 가격대만 가져간다",
    async ({ name, href }) => {
      openUrl(
        "/products/favor/sub/candle?subCategory=candle&q=a&sort=LATEST&price=UNDER-10k&utm=x",
      );
      render(<UrlProductFilters category="favor" subCategory="candle" />);

      await userEvent.click(screen.getByRole("button", { name }));

      expect(pushMock).toHaveBeenCalledWith(href);
    },
  );

  it.each(["all", "candle", "cookie"] as const)(
    "%s를 선택해도 카테고리의 모든 서브카테고리 버튼을 같은 순서로 보여주고 선택한 것만 누른 상태다",
    (subCategory) => {
      render(<UrlProductFilters category="favor" subCategory={subCategory} />);

      const buttons = screen.getAllByRole("button").slice(0, 7);
      expect(buttons.map((button) => button.textContent)).toEqual([
        "전체",
        "캔들",
        "디퓨저",
        "비누",
        "마그넷",
        "손수건",
        "쿠키",
      ]);
      expect(
        buttons
          .filter((button) => button.getAttribute("aria-pressed") === "true")
          .map((button) => button.textContent),
      ).toEqual([{ all: "전체", candle: "캔들", cookie: "쿠키" }[subCategory]]);
    },
  );

  it("category가 없으면 서브카테고리 버튼 대신 카테고리 링크를 보여준다", () => {
    render(
      <UrlProductFilters
        subCategory="all"
        availableCategories={["favor", "ceremony"]}
      />,
    );

    expect(screen.getByRole("link", { name: "답례품" })).toHaveAttribute(
      "href",
      "/products/favor",
    );
    expect(screen.getByRole("link", { name: "예식 용품" })).toHaveAttribute(
      "href",
      "/products/ceremony",
    );
    expect(
      screen.queryByRole("button", { name: "전체" }),
    ).not.toBeInTheDocument();
  });
});
