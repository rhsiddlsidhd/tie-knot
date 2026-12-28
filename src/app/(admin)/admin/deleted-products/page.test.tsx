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
  listAdminDeletedProductsMock,
  restoreProductActionMock,
  forceDeleteProductActionMock,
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
  listAdminDeletedProductsMock: vi.fn(),
  restoreProductActionMock: vi.fn(),
  forceDeleteProductActionMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/deleted-products",
  useSearchParams: () => navigationMocks.searchParams,
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/product", () => ({
  listAdminDeletedProducts: listAdminDeletedProductsMock,
}));
vi.mock("@/server/actions/restore-product-action", () => ({
  restoreProductAction: restoreProductActionMock,
}));
vi.mock("@/server/actions/force-delete-product-action", () => ({
  forceDeleteProductAction: forceDeleteProductActionMock,
}));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));

import DeletedProductsPage from "./page";

// Next.js가 페이지에 전달하는 조건을 그대로 넘겨, 페이지가 읽지 않는지 확인한다.
const Page: (props: {
  searchParams: Promise<Record<string, string>>;
}) => Promise<ReactNode> = DeletedProductsPage;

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
  status: "deleted",
  createdAt: "2026-09-01T00:00:00.000Z",
  deletedAt: "2026-10-05T00:00:00.000Z",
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

describe("관리자 휴지통 상품 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminDeletedProductsMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createTableState());
    useSWRMock.mockReturnValue({
      data: pageData,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("ADMIN 권한을 확인한 뒤 휴지통 표와 관리 열을 렌더링한다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([
      "썸네일",
      "상품명",
      "카테고리",
      "가격",
      "등록일",
      "삭제일",
      "관리",
    ]);
    expect(screen.getByRole("img", { name: "봄맞이 청첩장" })).toBeVisible();
    expect(screen.getByText("봄맞이 청첩장")).toBeVisible();
    expect(screen.getByText("초대장")).toBeVisible();
    expect(screen.getByRole("cell", { name: "29,000원" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026.9.1" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026.10.5" })).toBeVisible();
  });

  it("상품명·가격·등록일·삭제일 열만 정렬할 수 있다", async () => {
    await renderPage();

    expect(screen.getAllByRole("button", { name: /정렬$/ })).toHaveLength(4);
    for (const label of ["상품명", "가격", "등록일", "삭제일"]) {
      expect(
        screen.getByRole("button", { name: `${label} 정렬` }),
      ).toBeVisible();
    }
  });

  it("상품명·카테고리 검색을 제공하고 필터는 두지 않는다", async () => {
    await renderPage();

    expect(
      screen.getByRole("searchbox", { name: "상품명 또는 카테고리 검색" }),
    ).toBeVisible();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("제목과 휴지통 설명을 보여준다", async () => {
    await renderPage();

    expect(screen.getByRole("heading", { name: "휴지통" })).toBeVisible();
    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
    expect(
      screen.getByText(
        "삭제한 상품을 복구하거나 영구 삭제합니다. 영구 삭제한 상품은 되돌릴 수 없습니다.",
      ),
    ).toBeVisible();
  });

  it("URL 조건으로 한 번 조회해 브라우저와 같은 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);
    const searchParams = { page: "3", q: "봄", direction: "asc" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const listKey =
      "/api/admin/deleted-products?page=3&q=%EB%B4%84&direction=asc";
    listAdminDeletedProductsMock.mockResolvedValue({ ...pageData, page: 3 });

    await renderPage(searchParams);

    expect(listAdminDeletedProductsMock).toHaveBeenCalledExactlyOnceWith({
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
      "redirect:/admin/deleted-products",
    );
    expect(listAdminDeletedProductsMock).not.toHaveBeenCalled();
  });

  it("첫 목록을 조건 없는 클라이언트 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage();

    expect(getFallback()).toStrictEqual({
      "/api/admin/deleted-products?page=1": pageData,
    });
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(
      "/api/admin/deleted-products?page=1",
    );
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminDeletedProductsMock.mockRejectedValue(new Error("DB 오류"));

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

  it("복구를 누르면 상품명을 보여주는 확인 창을 열고, 확인하면 행 식별자로 복구한다", async () => {
    restoreProductActionMock.mockResolvedValue({
      success: true,
      data: { message: "상품이 성공적으로 복구되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(
      screen.getByRole("button", { name: "봄맞이 청첩장 복구" }),
    );

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("상품 복구")).toBeVisible();
    expect(
      within(dialog).getByText(
        "복구한 상품은 판매중 상태로 상품 목록에 돌아갑니다.",
      ),
    ).toBeVisible();
    expect(within(dialog).getByText("봄맞이 청첩장")).toBeVisible();
    expect(restoreProductActionMock).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "복구" }));

    await waitFor(() =>
      expect(restoreProductActionMock).toHaveBeenCalledExactlyOnceWith(
        "product-1",
      ),
    );
  });

  it("영구 삭제는 상품명을 그대로 입력해야 실행되고, 확인하면 행 식별자로 영구 삭제한다", async () => {
    forceDeleteProductActionMock.mockResolvedValue({
      success: true,
      data: { message: "상품이 영구적으로 삭제되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(
      screen.getByRole("button", { name: "봄맞이 청첩장 영구 삭제" }),
    );

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("상품 영구 삭제")).toBeVisible();
    expect(
      within(dialog).getByText(
        "이미지를 포함한 상품의 모든 데이터를 지웁니다. 영구 삭제한 상품은 복구할 수 없습니다.",
      ),
    ).toBeVisible();
    const confirmButton = within(dialog).getByRole("button", {
      name: "영구 삭제",
    });
    expect(confirmButton).toBeDisabled();

    await user.type(
      within(dialog).getByLabelText(
        '확인을 위해 상품명 "봄맞이 청첩장"을(를) 입력하세요',
      ),
      "봄맞이 청첩장",
    );
    await user.click(confirmButton);

    await waitFor(() =>
      expect(forceDeleteProductActionMock).toHaveBeenCalledExactlyOnceWith(
        "product-1",
      ),
    );
  });
});
