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
  listAdminTrashProductsMock,
  restoreProductActionMock,
  permanentlyDeleteProductActionMock,
  useOffsetTableListMock,
} = vi.hoisted(() => ({
  useSWRMock: vi.fn(),
  navigationMocks: { searchParams: new URLSearchParams() },
  swrConfigMock: vi.fn(
    ({
      children,
    }: {
      children: ReactNode;
      value: { cacheData: Record<string, unknown> };
    }) => children,
  ),
  verifySessionMock: vi.fn(),
  listAdminTrashProductsMock: vi.fn(),
  restoreProductActionMock: vi.fn(),
  permanentlyDeleteProductActionMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/trash/products",
  useSearchParams: () => navigationMocks.searchParams,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/product", () => ({
  listAdminTrashProducts: listAdminTrashProductsMock,
}));
vi.mock("@/server/actions/restore-product-action", () => ({
  restoreProductAction: restoreProductActionMock,
}));
vi.mock("@/server/actions/permanently-delete-product-action", () => ({
  permanentlyDeleteProductAction: permanentlyDeleteProductActionMock,
}));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));

import TrashProductsPage from "./page";

const product = {
  _id: "product-1",
  title: "봄맞이 청첩장",
  description: "봄 느낌 가득한 청첩장",
  thumbnail: "https://res.cloudinary.com/demo/thumb.jpg",
  price: 29000,
  views: 120,
  likesCount: 8,
  salesCount: 5,
  priority: 3,
  category: "mobile-invitation",
  subCategory: "wedding",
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
const query = {
  page: 1,
  q: "",
  sortState: null,
  params: {},
  isFiltered: false,
};

const createList = () => ({
  data: pageData,
  query,
  status: { isPending: false },
  refresh: vi.fn(),
  setPage: vi.fn(),
  setSearch: vi.fn(),
  toggleSort: vi.fn(),
  setParam: vi.fn(),
});

const renderPage = async (searchParams: Record<string, string> = {}) =>
  render(
    await TrashProductsPage({ searchParams: Promise.resolve(searchParams) }),
  );

const getCachedData = () => swrConfigMock.mock.calls[0]?.[0].value.cacheData;

describe("관리자 휴지통 상품 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminTrashProductsMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createList());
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
    expect(screen.getByText("모바일초대장")).toBeVisible();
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
    expect(
      screen.getByText(
        "삭제한 상품을 복구하거나 영구 삭제합니다. 영구 삭제한 상품은 되돌릴 수 없습니다.",
      ),
    ).toBeVisible();
  });

  it("URL 조건을 정규화한 요청 키로 첫 목록을 cacheData에 담는다", async () => {
    await renderPage({
      page: "02",
      q: " 청첩장 ",
      sort: "deletedAt",
      direction: "asc",
      status: "inactive",
    });

    expect(getCachedData()).toStrictEqual({
      "/api/admin/trash/products?page=2&q=%EC%B2%AD%EC%B2%A9%EC%9E%A5&sort=deletedAt&direction=asc":
        pageData,
    });
  });

  it("URL의 조건으로 조회한 결과를 cacheData에 담는다", async () => {
    // 서버 조회 입력을 응답에 그대로 싣는 stub. JSON은 undefined 값을 생략한다.
    listAdminTrashProductsMock.mockImplementation(async (input) => ({
      ...pageData,
      items: [{ ...product, title: JSON.stringify(input) }],
    }));

    await renderPage({ page: "2", sort: "price", direction: "asc" });

    const [cachedPage] = Object.values(
      getCachedData() ?? {},
    ) as (typeof pageData)[];
    expect(JSON.parse(cachedPage?.items[0]?.title ?? "{}")).toStrictEqual({
      page: 2,
      sort: "price",
      direction: "asc",
    });
  });

  it("같은 URL에서 서버 cacheData 키와 클라이언트 SWR 키가 일치한다", async () => {
    const searchParams = { page: "02", q: " a b ", sort: "title" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage(searchParams);

    const [cacheKey] = Object.keys(getCachedData() ?? {});
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(cacheKey);
    expect(cacheKey).toBe(
      "/api/admin/trash/products?page=2&q=a+b&sort=title&direction=desc",
    );
  });

  it("검색어가 101자면 서버 조회 결과 없이 표를 렌더링한다", async () => {
    await renderPage({ q: "가".repeat(101) });

    expect(getCachedData()).toBeUndefined();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminTrashProductsMock.mockRejectedValue(new Error("DB 오류"));

    await expect(
      TrashProductsPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("DB 오류");
  });

  it("인증에 실패하면(verifySession이 throw) 표를 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(
      TrashProductsPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("redirect");
  });

  it.each([
    { isFiltered: false, message: "삭제된 상품이 없습니다" },
    { isFiltered: true, message: "조건에 맞는 항목이 없습니다" },
  ])("빈 목록 안내를 표시한다 (조건: $isFiltered)", async (testCase) => {
    useOffsetTableListMock.mockReturnValue({
      ...createList(),
      data: { ...pageData, items: [], total: 0, totalPages: 0 },
      query: { ...query, isFiltered: testCase.isFiltered },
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

    await user.click(screen.getByRole("button", { name: "복구" }));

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
    permanentlyDeleteProductActionMock.mockResolvedValue({
      success: true,
      data: { message: "상품이 영구적으로 삭제되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("button", { name: "영구 삭제" }));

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
      expect(
        permanentlyDeleteProductActionMock,
      ).toHaveBeenCalledExactlyOnceWith("product-1"),
    );
  });
});
