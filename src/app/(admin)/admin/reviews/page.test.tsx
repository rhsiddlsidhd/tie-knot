import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import type * as UseOffsetTableListModule from "@/client/hooks/useOffsetTableList";

const {
  useSWRMock,
  navigationMocks,
  swrConfigMock,
  verifySessionMock,
  listAdminReviewsMock,
  useOffsetTableListMock,
  deleteReviewAsAdminMock,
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
  listAdminReviewsMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
  deleteReviewAsAdminMock: vi.fn(),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/reviews",
  useSearchParams: () => navigationMocks.searchParams,
}));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/review", () => ({
  listAdminReviews: listAdminReviewsMock,
}));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));
vi.mock("@/server/actions/delete-review-by-admin-action", () => ({
  deleteReviewByAdminAction: deleteReviewAsAdminMock,
}));

import ReviewsPage from "./page";

const review = {
  id: "review-1",
  productTitle: "봄빛 청첩장 세트",
  authorName: "김*준",
  rating: 4,
  content: "아주 만족합니다.",
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
};

const pageData = {
  items: [review],
  total: 21,
  page: 1,
  limit: 10,
  totalPages: 3,
};
const query = { page: 1, q: "", sortState: null, params: {}, isFiltered: false };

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
  render(await ReviewsPage({ searchParams: Promise.resolve(searchParams) }));

afterEach(() => vi.useRealTimers());

describe("관리자 리뷰 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminReviewsMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createList());
    useSWRMock.mockReturnValue({
      data: pageData,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("ADMIN 권한을 확인한 뒤 리뷰 테이블을 렌더링한다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["상품", "작성자", "평점", "내용", "작성일", "관리"]);
    expect(screen.getByText("김*준")).toBeInTheDocument();
  });

  it("평점과 작성일 열만 정렬할 수 있다", async () => {
    await renderPage();

    expect(screen.getByRole("button", { name: "평점 정렬" })).toBeVisible();
    expect(screen.getByRole("button", { name: "작성일 정렬" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "상품 정렬" })).toBeNull();
    expect(screen.queryByRole("button", { name: "작성자 정렬" })).toBeNull();
  });

  it("URL의 페이지로 조회한 목록을 cacheData에 담는다", async () => {
    listAdminReviewsMock.mockImplementation(async ({ page }) => ({
      ...pageData,
      page,
    }));

    await renderPage({ page: "2" });

    const [cachedPage] = Object.values(
      swrConfigMock.mock.calls[0]?.[0].value.cacheData ?? {},
    ) as (typeof pageData)[];
    expect(cachedPage?.page).toBe(2);
  });

  it("빈 검색어를 API와 동일하게 조건 없음으로 조회한다", async () => {
    // 서버 조회 입력을 응답에 그대로 싣는 stub. JSON은 undefined 값을 생략한다.
    listAdminReviewsMock.mockImplementation(async (input) => ({
      ...pageData,
      items: [{ ...review, content: JSON.stringify(input) }],
    }));

    await renderPage({ page: "2", q: " ", sort: "rating", direction: "asc" });

    const [cachedPage] = Object.values(
      swrConfigMock.mock.calls[0]?.[0].value.cacheData ?? {},
    ) as (typeof pageData)[];
    expect(JSON.parse(cachedPage?.items[0]?.content ?? "{}")).toStrictEqual({
      page: 2,
      sort: "rating",
      direction: "asc",
    });
  });

  it("정규화한 요청 키로 초기 목록을 cacheData에 담아 제공한다", async () => {
    await renderPage({ page: "02", q: " a b ", sort: "rating" });

    expect(swrConfigMock.mock.calls[0]?.[0]).toStrictEqual({
      children: expect.anything(),
      value: {
        cacheData: {
          "/api/admin/reviews?page=2&q=a+b&sort=rating&direction=desc":
            pageData,
        },
      },
    });
  });

  it("같은 URL에서 서버 cacheData 키와 클라이언트 SWR 키가 일치한다", async () => {
    const searchParams = { page: "02", q: " a b ", sort: "rating" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage(searchParams);

    const [cacheKey] = Object.keys(
      swrConfigMock.mock.calls[0]?.[0].value.cacheData ?? {},
    );
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(cacheKey);
    expect(cacheKey).toBe(
      "/api/admin/reviews?page=2&q=a+b&sort=rating&direction=desc",
    );
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminReviewsMock.mockRejectedValue(new Error("DB 오류"));

    await expect(
      ReviewsPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("DB 오류");
  });

  it("검색어가 101자면 서버 조회와 cacheData 없이 표를 렌더링한다", async () => {
    await renderPage({ q: "가".repeat(101) });

    expect(swrConfigMock.mock.calls[0]?.[0].value.cacheData).toBeUndefined();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("인증에 실패하면(verifySession이 throw) 테이블을 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(
      ReviewsPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("redirect");
    expect(listAdminReviewsMock).not.toHaveBeenCalled();
  });

  it("제목을 보여준다", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { name: "리뷰 관리" }),
    ).toBeInTheDocument();
  });

  it("정렬 헤더와 페이지 버튼은 현재 목록 훅을 사용한다", async () => {
    const list = createList();
    useOffsetTableListMock.mockReturnValue(list);
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("button", { name: "평점 정렬" }));
    await user.click(screen.getByRole("button", { name: "작성일 정렬" }));
    await user.click(screen.getByRole("button", { name: "2페이지" }));

    expect(list.toggleSort).toHaveBeenNthCalledWith(1, "rating");
    expect(list.toggleSort).toHaveBeenNthCalledWith(2, "createdAt");
    expect(list.setPage).toHaveBeenCalledWith(2);
  });

  it("검색어를 입력하면 debounce 뒤 검색을 반영한다", async () => {
    const list = createList();
    useOffsetTableListMock.mockReturnValue(list);
    await renderPage();
    vi.useFakeTimers();

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "김*준" },
    });
    act(() => vi.advanceTimersByTime(300));

    expect(list.setSearch).toHaveBeenCalledWith("김*준");
  });

  it("리뷰 전문을 확인한 뒤 해당 리뷰를 삭제하고 목록을 다시 조회한다", async () => {
    const list = createList();
    useOffsetTableListMock.mockReturnValue(list);
    deleteReviewAsAdminMock.mockResolvedValue({
      success: true,
      data: { message: "리뷰가 삭제되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = within(screen.getByRole("alertdialog"));
    expect(dialog.getByText(review.content)).toBeInTheDocument();
    expect(deleteReviewAsAdminMock).not.toHaveBeenCalled();
    await user.click(dialog.getByRole("button", { name: "삭제" }));

    expect(deleteReviewAsAdminMock).toHaveBeenCalledWith(review.id);
    expect(list.refresh).toHaveBeenCalledOnce();
  });

  it.each([
    { q: "", message: "작성된 리뷰가 없습니다" },
    { q: "없는 리뷰", message: "조건에 맞는 항목이 없습니다" },
  ])("빈 목록의 안내를 표시한다 (검색어: $q)", async ({ q, message }) => {
    useOffsetTableListMock.mockReturnValue({
      ...createList(),
      data: { ...pageData, items: [], total: 0, totalPages: 0 },
      query: { ...query, q, isFiltered: q !== "" },
    });
    await renderPage(q ? { q } : {});

    expect(screen.getByText(message)).toBeInTheDocument();
  });
});
