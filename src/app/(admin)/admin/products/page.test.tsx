import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import type * as UseOffsetTableListModule from "@/client/hooks/useOffsetTableList";

const {
  useSWRMock,
  navigationMocks,
  swrConfigMock,
  verifySessionMock,
  listAdminProductsMock,
  deleteProductActionMock,
  updateProductStatusActionMock,
  useOffsetTableListMock,
} = vi.hoisted(() => ({
  useSWRMock: vi.fn(),
  navigationMocks: { searchParams: new URLSearchParams() },
  swrConfigMock: vi.fn(
    ({
      children,
    }: {
      children: ReactNode;
      value: { fallback: Record<string, unknown> };
    }) => children,
  ),
  verifySessionMock: vi.fn(),
  listAdminProductsMock: vi.fn(),
  deleteProductActionMock: vi.fn(),
  updateProductStatusActionMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/products",
  useSearchParams: () => navigationMocks.searchParams,
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/product", () => ({
  listAdminProducts: listAdminProductsMock,
}));
vi.mock("@/server/actions/delete-product-action", () => ({
  deleteProductAction: deleteProductActionMock,
}));
vi.mock("@/server/actions/update-product-status-action", () => ({
  updateProductStatusAction: updateProductStatusActionMock,
}));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));

import ProductsPage from "./page";

// Next.js가 페이지에 전달하는 조건을 그대로 넘겨, 페이지가 읽지 않는지 확인한다.
const Page: (props: {
  searchParams: Promise<Record<string, string>>;
}) => Promise<ReactNode> = ProductsPage;

const product = {
  id: "product-1",
  title: "봄맞이 청첩장",
  description: "봄 느낌 가득한 청첩장",
  thumbnail: "https://res.cloudinary.com/demo/thumb.jpg",
  price: 29000,
  views: 120,
  likesCount: 8,
  salesCount: 5,
  priority: 3,
  category: "invitation",
  subCategory: "mobile-wedding-invitation",
  isPremium: true,
  isFeatured: false,
  status: "active",
  createdAt: "2026-09-01T00:00:00.000Z",
  deletedAt: null,
};

const pageData = {
  items: [product],
  total: 21,
  page: 1,
  limit: 10,
  totalPages: 3,
};
const createTableState = () => ({
  list: pageData,
  refresh: vi.fn(),
});

const renderPage = async (searchParams: Record<string, string> = {}) =>
  render(await Page({ searchParams: Promise.resolve(searchParams) }));

const getFallback = () => swrConfigMock.mock.calls[0]?.[0].value.fallback;

describe("관리자 상품 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminProductsMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createTableState());
    useSWRMock.mockReturnValue({
      data: pageData,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("ADMIN 권한을 확인한 뒤 상품 표와 관리 열을 렌더링한다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([
      "썸네일",
      "상품명",
      "카테고리",
      "하위 카테고리",
      "가격",
      "타입",
      "판매 상태",
      "조회수",
      "좋아요",
      "판매량",
      "우선순위",
      "등록일",
      "관리",
    ]);
    expect(screen.getByRole("img", { name: "봄맞이 청첩장" })).toBeVisible();
    const description = screen.getByText("봄 느낌 가득한 청첩장");
    expect(description).toBeVisible();
    expect(description.closest("td")).toHaveTextContent(
      "봄맞이 청첩장봄 느낌 가득한 청첩장",
    );
    expect(screen.getByText("초대장")).toBeVisible();
    expect(screen.getByText("모바일 청첩장")).toBeVisible();
    expect(screen.getByRole("cell", { name: "29,000원" })).toBeVisible();
    expect(screen.getByText("프리미엄")).toBeVisible();
    expect(screen.queryByText("추천")).toBeNull();
    expect(
      screen.getByRole("combobox", { name: "봄맞이 청첩장 판매 상태" }),
    ).toHaveTextContent("판매중");
    expect(screen.getByRole("cell", { name: "120" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "8" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "5" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "3" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026.9.1" })).toBeVisible();
  });

  it("상품명·가격·조회수·좋아요·판매량·우선순위·등록일 열만 정렬할 수 있다", async () => {
    await renderPage();

    expect(screen.getAllByRole("button", { name: /정렬$/ })).toHaveLength(7);
    for (const label of [
      "상품명",
      "가격",
      "조회수",
      "좋아요",
      "판매량",
      "우선순위",
      "등록일",
    ]) {
      expect(
        screen.getByRole("button", { name: `${label} 정렬` }),
      ).toBeVisible();
    }
  });

  it("상품명·카테고리 검색을 제공한다", async () => {
    await renderPage();

    expect(
      screen.getByRole("searchbox", { name: "상품명 또는 카테고리 검색" }),
    ).toBeVisible();
  });

  it("판매 상태 필터 선택지를 제공한다", async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("combobox", { name: "상태" }));

    expect(
      (await screen.findAllByRole("option")).map((o) => o.textContent),
    ).toEqual(["전체", "판매중", "비활성", "품절"]);
  });

  it("URL 조건으로 한 번 조회해 브라우저와 같은 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);
    const searchParams = { page: "3", q: "봄", direction: "asc" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const listKey = "/api/admin/products?page=3&q=%EB%B4%84&direction=asc";
    listAdminProductsMock.mockResolvedValue({ ...pageData, page: 3 });

    await renderPage(searchParams);

    expect(listAdminProductsMock).toHaveBeenCalledExactlyOnceWith({
      page: 3,
      q: "봄",
      direction: "asc",
    });
    expect(getFallback()).toStrictEqual({
      [listKey]: { ...pageData, page: 3 },
    });
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(listKey);
  });

  it("조회할 수 없는 조건이면 조회하지 않고 조건 없는 목록으로 보낸다", async () => {
    await expect(renderPage({ q: "a".repeat(101) })).rejects.toThrow(
      "redirect:/admin/products",
    );
    expect(listAdminProductsMock).not.toHaveBeenCalled();
  });

  it("첫 목록을 조건 없는 클라이언트 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage();

    expect(getFallback()).toStrictEqual({
      "/api/admin/products?page=1": pageData,
    });
    expect(useSWRMock.mock.calls[0]?.[0]).toBe("/api/admin/products?page=1");
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminProductsMock.mockRejectedValue(new Error("DB 오류"));

    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "DB 오류",
    );
  });

  it("인증에 실패하면(verifySession이 throw) 표를 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "redirect",
    );
  });

  it.each([
    { isFiltered: false, message: "항목이 없습니다" },
    { isFiltered: true, message: "조건에 맞는 항목이 없습니다" },
  ])("빈 목록 안내를 표시한다 (조건: $isFiltered)", async (testCase) => {
    navigationMocks.searchParams = new URLSearchParams(
      testCase.isFiltered ? "q=없는 이름" : "",
    );
    useOffsetTableListMock.mockReturnValue({
      ...createTableState(),
      list: { ...pageData, items: [], total: 0, totalPages: 0 },
    });
    await renderPage();

    expect(screen.getByText(testCase.message)).toBeInTheDocument();
  });

  it("제목·설명과 휴지통·상품 등록 링크를 보여준다", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { name: "상품 목록" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("등록된 템플릿 상품을 관리합니다."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "상품 등록" })).toHaveAttribute(
      "href",
      "/admin/products/new",
    );
    expect(screen.getByRole("link", { name: "휴지통" })).toHaveAttribute(
      "href",
      "/admin/deleted-products",
    );
  });

  it("상품명은 상품 수정 페이지로 이동하는 링크이고 관리 열에는 수정을 두지 않는다", async () => {
    await renderPage();

    expect(screen.getByRole("link", { name: "봄맞이 청첩장" })).toHaveAttribute(
      "href",
      "/admin/products/product-1/edit",
    );
    expect(screen.queryByRole("link", { name: "수정" })).toBeNull();
  });

  it("판매 상태를 고르면 행 식별자와 고른 상태로 상태 변경을 요청한다", async () => {
    updateProductStatusActionMock.mockResolvedValue({
      success: true,
      data: { message: "상품 상태가 변경되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(
      screen.getByRole("combobox", { name: "봄맞이 청첩장 판매 상태" }),
    );
    await user.click(await screen.findByRole("option", { name: "품절" }));

    await waitFor(() =>
      expect(updateProductStatusActionMock).toHaveBeenCalledExactlyOnceWith(
        "product-1",
        "soldOut",
      ),
    );
  });

  it("휴지통으로 이동을 누르면 상품명을 보여주는 확인 창을 열고, 확인하면 행 식별자로 이동시킨다", async () => {
    deleteProductActionMock.mockResolvedValue({
      success: true,
      data: { message: "상품을 휴지통으로 옮겼습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(
      screen.getByRole("button", { name: "봄맞이 청첩장 휴지통으로 이동" }),
    );

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("상품을 휴지통으로 이동")).toBeVisible();
    expect(
      within(dialog).getByText(
        "휴지통으로 옮긴 상품은 판매 목록에서 사라지며 휴지통에서 복구할 수 있습니다. 복구하면 판매중 상태가 됩니다.",
      ),
    ).toBeVisible();
    expect(within(dialog).getByText("봄맞이 청첩장")).toBeVisible();
    expect(deleteProductActionMock).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole("button", { name: "휴지통으로 이동" }),
    );

    await waitFor(() =>
      expect(deleteProductActionMock).toHaveBeenCalledExactlyOnceWith(
        "product-1",
      ),
    );
  });
});
