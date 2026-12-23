import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import type * as UseOffsetTableListModule from "@/client/hooks/useOffsetTableList";

const {
  useSWRMock,
  navigationMocks,
  swrConfigMock,
  verifySessionMock,
  getPremiumFeatureServiceMock,
  listAdminFeatureProductBindingsMock,
  setProductPremiumFeatureActionMock,
  useOffsetTableListMock,
  notFoundMock,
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
  getPremiumFeatureServiceMock: vi.fn(),
  listAdminFeatureProductBindingsMock: vi.fn(),
  setProductPremiumFeatureActionMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
  usePathname: () => "/admin/premium-features/feature-1/products",
  useSearchParams: () => navigationMocks.searchParams,
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/premium-feature", () => ({
  getPremiumFeatureService: getPremiumFeatureServiceMock,
}));
vi.mock("@/server/data/product", () => ({
  listAdminFeatureProductBindings: listAdminFeatureProductBindingsMock,
}));
vi.mock("@/server/actions/set-product-premium-feature-action", () => ({
  setProductPremiumFeatureAction: setProductPremiumFeatureActionMock,
}));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));

import FeatureProductsPage from "./page";

const attachedProduct = {
  _id: "product-1",
  title: "봄 청첩장",
  price: 30000,
  status: "active",
  attached: true,
};
const unattachedProduct = {
  _id: "product-2",
  title: "겨울 청첩장",
  price: 45000,
  status: "soldOut",
  attached: false,
};

const pageData = {
  items: [attachedProduct, unattachedProduct],
  total: 2,
  page: 1,
  limit: 10,
  totalPages: 1,
};
const query = {
  page: 1,
  q: "",
  sortState: null,
  params: { attached: null },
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

const callPage = (searchParams: Record<string, string> = {}) =>
  FeatureProductsPage({
    params: Promise.resolve({ id: "feature-1" }),
    searchParams: Promise.resolve(searchParams),
  });

const renderPage = async (searchParams: Record<string, string> = {}) =>
  render(await callPage(searchParams));

const getCachedData = () => swrConfigMock.mock.calls[0]?.[0].value.cacheData;

describe("기능별 연결 상품 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({ role: "ADMIN" });
    getPremiumFeatureServiceMock.mockResolvedValue([
      { _id: "feature-1", label: "갤러리 확대 보기" },
    ]);
    listAdminFeatureProductBindingsMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createList());
    useSWRMock.mockReturnValue({
      data: pageData,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("연결·상품명·가격·상태 열로 상품을 표시한다", async () => {
    await renderPage();

    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["연결", "상품명", "가격", "상태"]);
    expect(screen.getByRole("cell", { name: "봄 청첩장" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "30,000원" })).toBeVisible();
    expect(screen.getByText("판매중")).toBeVisible();
    expect(screen.getByText("품절")).toBeVisible();
  });

  it("연결 체크박스는 서버의 연결 여부를 표시한다", async () => {
    await renderPage();

    expect(
      screen.getByRole("checkbox", { name: "봄 청첩장 연결" }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "겨울 청첩장 연결" }),
    ).not.toBeChecked();
  });

  it("체크박스를 바꾸면 기능 id와 상품 id로 연결 여부를 저장한다", async () => {
    setProductPremiumFeatureActionMock.mockResolvedValue({
      success: true,
      data: { message: "상품에 기능을 연결했습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("checkbox", { name: "겨울 청첩장 연결" }));

    await waitFor(() =>
      expect(
        setProductPremiumFeatureActionMock,
      ).toHaveBeenCalledExactlyOnceWith("feature-1", "product-2", true),
    );
  });

  it("상품명·가격 열만 정렬할 수 있다", async () => {
    await renderPage();

    expect(screen.getByRole("button", { name: "상품명 정렬" })).toBeVisible();
    expect(screen.getByRole("button", { name: "가격 정렬" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "연결 정렬" })).toBeNull();
    expect(screen.queryByRole("button", { name: "상태 정렬" })).toBeNull();
  });

  it("상품명 검색을 제공한다", async () => {
    await renderPage();

    expect(
      screen.getByRole("searchbox", { name: "상품명 검색" }),
    ).toBeVisible();
  });

  it("연결 여부 필터 선택지를 제공한다", async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("combobox", { name: "연결 여부" }));

    expect(
      (await screen.findAllByRole("option")).map((o) => o.textContent),
    ).toEqual(["전체", "연결됨", "미연결"]);
  });

  it("URL 조건을 정규화한 요청 키로 첫 목록을 cacheData에 담는다", async () => {
    await renderPage({
      page: "02",
      q: " card ",
      attached: "unattached",
      sort: "price",
    });

    expect(getCachedData()).toStrictEqual({
      "/api/admin/premium-features/feature-1/products?page=2&q=card&sort=price&direction=desc&attached=unattached":
        pageData,
    });
  });

  it("기능 id와 URL의 조건으로 조회한 결과를 cacheData에 담는다", async () => {
    // 서버 조회 입력을 응답에 그대로 싣는 stub. JSON은 undefined 값을 생략한다.
    listAdminFeatureProductBindingsMock.mockImplementation(
      async (featureId, input) => ({
        ...pageData,
        items: [
          { ...attachedProduct, title: JSON.stringify([featureId, input]) },
        ],
      }),
    );

    await renderPage({ page: "2", attached: "attached", direction: "asc" });

    const [cachedPage] = Object.values(
      getCachedData() ?? {},
    ) as (typeof pageData)[];
    expect(JSON.parse(cachedPage?.items[0]?.title ?? "[]")).toStrictEqual([
      "feature-1",
      { page: 2, attached: "attached", direction: "asc" },
    ]);
  });

  it("같은 URL에서 서버 cacheData 키와 클라이언트 SWR 키가 일치한다", async () => {
    const searchParams = { page: "02", q: " a b ", attached: "attached" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage(searchParams);

    const [cacheKey] = Object.keys(getCachedData() ?? {});
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(cacheKey);
    expect(cacheKey).toBe(
      "/api/admin/premium-features/feature-1/products?page=2&q=a+b&attached=attached",
    );
  });

  it("검색어가 101자면 서버 조회 결과 없이 표를 렌더링한다", async () => {
    await renderPage({ q: "가".repeat(101) });

    expect(getCachedData()).toBeUndefined();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminFeatureProductBindingsMock.mockRejectedValue(new Error("DB 오류"));

    await expect(callPage()).rejects.toThrow("DB 오류");
  });

  it.each([
    { isFiltered: false, message: "연결할 수 있는 프리미엄 상품이 없습니다" },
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

  it("기능 이름이 들어간 제목·설명과 기능 목록 이동 링크를 보여준다", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { name: '"갤러리 확대 보기" 연결 상품' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "체크하면 바로 반영됩니다. 프리미엄 상품만 목록에 표시됩니다.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "기능 목록" })).toHaveAttribute(
      "href",
      "/admin/premium-features",
    );
  });

  it("기능이 없으면 notFound를 호출하고 목록을 조회하지 않는다", async () => {
    getPremiumFeatureServiceMock.mockResolvedValue([]);

    await expect(callPage()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(listAdminFeatureProductBindingsMock).not.toHaveBeenCalled();
  });

  it("인증에 실패하면(verifySession이 throw) 기능을 조회하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(callPage()).rejects.toThrow("redirect");
    expect(getPremiumFeatureServiceMock).not.toHaveBeenCalled();
  });
});
