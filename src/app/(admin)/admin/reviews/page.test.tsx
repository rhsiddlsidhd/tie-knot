import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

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
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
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
const createTableState = () => ({ list: pageData, refresh: vi.fn() });

// Next.js가 페이지에 전달하는 조건과 브라우저에서 읽는 조건을 맞춘다.
const Page: (props: {
  searchParams: Promise<Record<string, string>>;
}) => Promise<ReactNode> = ReviewsPage;

const renderPage = async (searchParams: Record<string, string> = {}) => {
  navigationMocks.searchParams = new URLSearchParams(searchParams);
  return render(await Page({ searchParams: Promise.resolve(searchParams) }));
};

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("관리자 리뷰 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminReviewsMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createTableState());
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

  it("URL 조건으로 한 번 조회해 브라우저와 같은 SWR 키의 fallback으로 제공한다", async () => {
    const searchParams = { page: "3", q: "봄", direction: "asc" };
    const listKey = "/api/admin/reviews?page=3&q=%EB%B4%84&direction=asc";
    listAdminReviewsMock.mockResolvedValue({ ...pageData, page: 3 });

    await renderPage(searchParams);

    expect(listAdminReviewsMock).toHaveBeenCalledExactlyOnceWith({
      page: 3,
      q: "봄",
      direction: "asc",
    });
    expect(swrConfigMock.mock.calls[0]?.[0].value.fallback).toStrictEqual({
      [listKey]: { ...pageData, page: 3 },
    });
  });

  it("조회할 수 없는 조건이면 조회하지 않고 조건 없는 목록으로 보낸다", async () => {
    await expect(renderPage({ q: "a".repeat(101) })).rejects.toThrow(
      "redirect:/admin/reviews",
    );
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

  it("정렬 헤더와 페이지 버튼을 누르면 URL의 정렬과 페이지를 바꾼다", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    const pushState = vi.spyOn(window.history, "pushState");
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("button", { name: "평점 정렬" }));
    expect(replaceState).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?sort=rating&direction=desc",
    );

    await user.click(screen.getByRole("button", { name: "2페이지" }));
    expect(pushState).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?page=2",
    );
  });

  it("검색어를 입력하면 debounce 뒤 URL의 검색어를 바꾼다", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    await renderPage();
    vi.useFakeTimers();

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "김*준" },
    });
    act(() => vi.advanceTimersByTime(300));

    expect(replaceState).toHaveBeenLastCalledWith(
      null,
      "",
      "/admin/reviews?q=%EA%B9%80*%EC%A4%80",
    );
  });

  it("리뷰 전문을 확인한 뒤 해당 리뷰를 삭제하고 목록을 다시 조회한다", async () => {
    const tableState = createTableState();
    useOffsetTableListMock.mockReturnValue(tableState);
    deleteReviewAsAdminMock.mockResolvedValue({
      success: true,
      data: { message: "리뷰가 삭제되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(
      screen.getByRole("button", { name: "봄빛 청첩장 세트 김*준 삭제" }),
    );
    const dialog = within(screen.getByRole("alertdialog"));
    expect(dialog.getByText(review.content)).toBeInTheDocument();
    expect(deleteReviewAsAdminMock).not.toHaveBeenCalled();
    await user.click(dialog.getByRole("button", { name: "삭제" }));

    expect(deleteReviewAsAdminMock).toHaveBeenCalledWith(review.id);
    expect(tableState.refresh).toHaveBeenCalledOnce();
  });

  it.each([
    { q: "", message: "항목이 없습니다" },
    { q: "없는 리뷰", message: "조건에 맞는 항목이 없습니다" },
  ])("빈 목록의 안내를 표시한다 (검색어: $q)", async ({ q, message }) => {
    useOffsetTableListMock.mockReturnValue({
      ...createTableState(),
      list: { ...pageData, items: [], total: 0, totalPages: 0 },
    });
    await renderPage(q ? { q } : {});

    expect(screen.getByText(message)).toBeInTheDocument();
  });
});
