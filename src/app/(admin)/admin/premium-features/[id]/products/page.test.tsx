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
  listPremiumFeaturesByIdsMock,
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
      value: { fallback: Record<string, unknown> };
    }) => children,
  ),
  verifySessionMock: vi.fn(),
  listPremiumFeaturesByIdsMock: vi.fn(),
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
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/premium-feature", () => ({
  listPremiumFeaturesByIds: listPremiumFeaturesByIdsMock,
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

// Next.js가 페이지에 전달하는 조건을 그대로 넘겨, 페이지가 읽지 않는지 확인한다.
const Page: (props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) => Promise<ReactNode> = FeatureProductsPage;

const attachedProduct = {
  id: "product-1",
  title: "봄 청첩장",
  price: 30000,
  status: "active",
  attached: true,
};
const unattachedProduct = {
  id: "product-2",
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
const createTableState = () => ({
  list: pageData,
  refresh: vi.fn(),
});

const callPage = (searchParams: Record<string, string> = {}) =>
  Page({
    params: Promise.resolve({ id: "feature-1" }),
    searchParams: Promise.resolve(searchParams),
  });

const renderPage = async (searchParams: Record<string, string> = {}) =>
  render(await callPage(searchParams));

const getFallback = () => swrConfigMock.mock.calls[0]?.[0].value.fallback;

describe("기능별 연결 상품 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({ role: "ADMIN" });
    listPremiumFeaturesByIdsMock.mockResolvedValue([
      { id: "feature-1", label: "갤러리 확대 보기" },
    ]);
    listAdminFeatureProductBindingsMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createTableState());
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

    await user.click(
      screen.getByRole("checkbox", { name: "겨울 청첩장 연결" }),
    );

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

  it("URL 조건으로 한 번 조회해 브라우저와 같은 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);
    const searchParams = { page: "3", q: "봄", direction: "asc" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const listKey =
      "/api/admin/premium-features/feature-1/products?page=3&q=%EB%B4%84&direction=asc";
    listAdminFeatureProductBindingsMock.mockResolvedValue({
      ...pageData,
      page: 3,
    });

    await renderPage(searchParams);

    expect(listAdminFeatureProductBindingsMock).toHaveBeenCalledExactlyOnceWith(
      "feature-1",
      {
        page: 3,
        q: "봄",
        direction: "asc",
      },
    );
    expect(getFallback()).toStrictEqual({
      [listKey]: { ...pageData, page: 3 },
    });
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(listKey);
  });

  it("조회할 수 없는 조건이면 조회하지 않고 조건 없는 목록으로 보낸다", async () => {
    await expect(renderPage({ q: "a".repeat(101) })).rejects.toThrow(
      "redirect:/admin/premium-features/feature-1/products",
    );
    expect(listAdminFeatureProductBindingsMock).not.toHaveBeenCalled();
  });

  it("첫 목록을 조건 없는 클라이언트 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage();

    expect(getFallback()).toStrictEqual({
      "/api/admin/premium-features/feature-1/products?page=1": pageData,
    });
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(
      "/api/admin/premium-features/feature-1/products?page=1",
    );
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminFeatureProductBindingsMock.mockRejectedValue(new Error("DB 오류"));

    await expect(callPage()).rejects.toThrow("DB 오류");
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

  it("제목·설명과 기능 수정 화면 이동 링크를 보여주고, 기능 이름은 표 위에 표시한다", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { name: "연결 상품" }),
    ).toBeInTheDocument();
    expect(screen.getByText("기능: 갤러리 확대 보기")).toBeVisible();
    expect(
      screen.getByText(
        "체크하면 바로 반영됩니다. 프리미엄 상품만 목록에 표시됩니다.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "기능 수정" })).toHaveAttribute(
      "href",
      "/admin/premium-features/feature-1/edit",
    );
  });

  it("기능이 없으면 notFound를 호출하고 목록을 조회하지 않는다", async () => {
    listPremiumFeaturesByIdsMock.mockResolvedValue([]);

    await expect(callPage()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(listAdminFeatureProductBindingsMock).not.toHaveBeenCalled();
  });

  it("인증에 실패하면(verifySession이 throw) 기능을 조회하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(callPage()).rejects.toThrow("redirect");
    expect(listPremiumFeaturesByIdsMock).not.toHaveBeenCalled();
  });
});
