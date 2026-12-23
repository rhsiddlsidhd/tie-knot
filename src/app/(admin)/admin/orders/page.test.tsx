import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import type * as UseOffsetTableListModule from "@/client/hooks/useOffsetTableList";

const {
  useSWRMock,
  navigationMocks,
  swrConfigMock,
  verifySessionMock,
  listAdminOrdersMock,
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
  listAdminOrdersMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/orders",
  useSearchParams: () => navigationMocks.searchParams,
}));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/order", () => ({
  listAdminOrders: listAdminOrdersMock,
}));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));

import OrdersPage from "./page";

const order = {
  merchantUid: "ORD-20260901-0001",
  productTitle: "봄빛 청첩장",
  orderStatus: "CONFIRMED",
  finalPrice: 39000,
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
};

const pageData = {
  items: [order],
  total: 21,
  page: 1,
  limit: 10,
  totalPages: 3,
};
const query = {
  page: 1,
  q: "",
  sortState: null,
  params: { status: null },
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
  render(await OrdersPage({ searchParams: Promise.resolve(searchParams) }));

const getCachedData = () => swrConfigMock.mock.calls[0]?.[0].value.cacheData;

describe("관리자 주문 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminOrdersMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createList());
    useSWRMock.mockReturnValue({
      data: pageData,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("ADMIN 권한을 확인한 뒤 주문 표를 렌더링하고 구매자·관리 열은 없다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["주문번호", "상품명", "주문 상태", "결제 금액", "주문일"]);
    expect(screen.getByRole("cell", { name: order.merchantUid })).toBeVisible();
    expect(screen.getByRole("cell", { name: "결제완료" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "39,000원" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026.9.1" })).toBeVisible();
  });

  it("주문 상태 배지는 상태에 맞는 모양으로 표시한다", async () => {
    useOffsetTableListMock.mockReturnValue({
      ...createList(),
      data: {
        ...pageData,
        items: [
          order,
          { ...order, merchantUid: "ORD-2", orderStatus: "CANCELLED" },
        ],
      },
    });

    await renderPage();

    expect(screen.getByText("결제완료")).toHaveAttribute(
      "data-variant",
      "default",
    );
    expect(screen.getByText("취소")).toHaveAttribute(
      "data-variant",
      "destructive",
    );
  });

  it("결제 금액과 주문일 열만 정렬할 수 있다", async () => {
    await renderPage();

    expect(
      screen.getByRole("button", { name: "결제 금액 정렬" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "주문일 정렬" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "주문번호 정렬" })).toBeNull();
    expect(screen.queryByRole("button", { name: "주문 상태 정렬" })).toBeNull();
  });

  it("주문번호 완전 일치 검색과 주문 상태 필터를 제공한다", async () => {
    const user = userEvent.setup();
    await renderPage();

    expect(
      screen.getByRole("searchbox", { name: "주문번호 완전 일치 검색" }),
    ).toBeVisible();
    await user.click(screen.getByRole("combobox", { name: "주문 상태" }));
    expect(
      (await screen.findAllByRole("option")).map((o) => o.textContent),
    ).toEqual(["전체", "주문대기", "결제완료", "완료", "취소"]);
  });

  it("URL 조건을 정규화한 요청 키로 첫 목록을 cacheData에 담는다", async () => {
    await renderPage({
      page: "02",
      q: " ORD-1 ",
      status: "PENDING",
      sort: "finalPrice",
    });

    expect(getCachedData()).toStrictEqual({
      "/api/admin/orders?page=2&q=ORD-1&sort=finalPrice&direction=desc&status=PENDING":
        pageData,
    });
  });

  it("URL의 조건으로 조회한 결과를 cacheData에 담는다", async () => {
    // 서버 조회 입력을 응답에 그대로 싣는 stub. JSON은 undefined 값을 생략한다.
    listAdminOrdersMock.mockImplementation(async (input) => ({
      ...pageData,
      items: [{ ...order, productTitle: JSON.stringify(input) }],
    }));

    await renderPage({ page: "2", status: "CANCELLED", direction: "asc" });

    const [cachedPage] = Object.values(
      getCachedData() ?? {},
    ) as (typeof pageData)[];
    expect(
      JSON.parse(cachedPage?.items[0]?.productTitle ?? "{}"),
    ).toStrictEqual({ page: 2, status: "CANCELLED", direction: "asc" });
  });

  it("같은 URL에서 서버 cacheData 키와 클라이언트 SWR 키가 일치한다", async () => {
    const searchParams = { page: "02", q: " a b ", status: "COMPLETED" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage(searchParams);

    const [cacheKey] = Object.keys(getCachedData() ?? {});
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(cacheKey);
    expect(cacheKey).toBe("/api/admin/orders?page=2&q=a+b&status=COMPLETED");
  });

  it("검색어가 101자면 서버 조회 결과 없이 표를 렌더링한다", async () => {
    await renderPage({ q: "가".repeat(101) });

    expect(getCachedData()).toBeUndefined();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminOrdersMock.mockRejectedValue(new Error("DB 오류"));

    await expect(
      OrdersPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("DB 오류");
  });

  it("인증에 실패하면(verifySession이 throw) 표를 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(
      OrdersPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("redirect");
  });

  it.each([
    { isFiltered: false, message: "주문이 없습니다" },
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

  it("제목과 설명을 보여준다", async () => {
    await renderPage();

    expect(screen.getByText("주문 목록과 상태를 확인합니다.")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "주문 관리" }),
    ).toBeInTheDocument();
  });
});
