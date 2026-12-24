import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import * as adminReviewList from "@/domain/schemas/admin-review-list";

const {
  navigationMocks,
  swrConfigMock,
  verifySessionMock,
  listAdminReviewsMock,
  useOffsetTableListMock,
  deleteReviewAsAdminMock,
} = vi.hoisted(() => ({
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
  listAdminReviewsMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
  deleteReviewAsAdminMock: vi.fn(),
}));
vi.mock("swr", () => ({
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/reviews",
  useSearchParams: () => navigationMocks.searchParams,
}));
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

// Next.js가 페이지에 전달하는 조건과 브라우저에서 읽는 조건을 맞춘다.
const Page: (props: {
  searchParams: Promise<Record<string, string>>;
}) => Promise<ReactNode> = ReviewsPage;

const renderPage = async (searchParams: Record<string, string> = {}) => {
  navigationMocks.searchParams = new URLSearchParams(searchParams);
  return render(await Page({ searchParams: Promise.resolve(searchParams) }));
};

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

  it("URL에 조회 조건이 있어도 관리자 인증 후 기본 1페이지만 한 번 조회한다", async () => {
    await renderPage({ page: "3", q: "김", sort: "rating", direction: "asc" });

    expect(verifySessionMock).toHaveBeenCalledExactlyOnceWith("ADMIN");
    expect(verifySessionMock).toHaveBeenCalledBefore(listAdminReviewsMock);
    expect(listAdminReviewsMock).toHaveBeenCalledExactlyOnceWith({
      page: 1,
      limit: undefined,
      q: undefined,
      sort: undefined,
      direction: undefined,
    });
  });

  it("URL에 페이지와 검색어가 있어도 기본 키 하나에만 조회 결과를 제공한다", async () => {
    await renderPage({ page: "3", q: "김" });

    expect(swrConfigMock).toHaveBeenCalledOnce();
    expect(swrConfigMock.mock.calls[0]?.[0].value.fallback).toStrictEqual({
      "/api/admin/reviews?page=1": pageData,
    });
  });

  it("기본 조건 파싱이 실패하면 조회 없이 검증 오류를 전파한다", async () => {
    vi.spyOn(
      adminReviewList,
      "safeParseAdminReviewListQuery",
    ).mockReturnValueOnce({
      success: false,
      error: { page: ["잘못된 페이지입니다."] },
    });

    await expect(renderPage()).rejects.toMatchObject({
      name: "AppError",
      category: "VALIDATION",
      message: "요청 값을 확인해주세요.",
      fieldErrors: { page: ["잘못된 페이지입니다."] },
    });
    expect(listAdminReviewsMock).not.toHaveBeenCalled();
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    const error = new Error("DB 오류");
    listAdminReviewsMock.mockRejectedValue(error);

    await expect(renderPage()).rejects.toBe(error);
  });

  it("인증에 실패하면 목록을 조회하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(renderPage()).rejects.toThrow("redirect");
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
