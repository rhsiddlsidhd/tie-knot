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
  listAdminPremiumFeaturesMock,
  deletePremiumFeatureActionMock,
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
  listAdminPremiumFeaturesMock: vi.fn(),
  deletePremiumFeatureActionMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/premium-features",
  useSearchParams: () => navigationMocks.searchParams,
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/premium-feature", () => ({
  listAdminPremiumFeatures: listAdminPremiumFeaturesMock,
}));
vi.mock("@/server/actions/delete-premium-feature-action", () => ({
  deletePremiumFeatureAction: deletePremiumFeatureActionMock,
}));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));

import PremiumFeaturesPage from "./page";

// Next.js가 페이지에 전달하는 조건을 그대로 넘겨, 페이지가 읽지 않는지 확인한다.
const Page: (props: {
  searchParams: Promise<Record<string, string>>;
}) => Promise<ReactNode> = PremiumFeaturesPage;

const feature = {
  id: "feature-1",
  code: "GALLERY_LIGHTBOX",
  label: "갤러리 확대",
  description: "사진을 눌러 크게 봅니다.",
  additionalPrice: 3000,
  isActive: true,
  createdAt: "2026-09-01T00:00:00.000Z",
};

const pageData = {
  items: [feature],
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

describe("관리자 프리미엄 기능 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminPremiumFeaturesMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createTableState());
    useSWRMock.mockReturnValue({
      data: pageData,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("ADMIN 권한을 확인한 뒤 기능 표와 관리 열을 렌더링한다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([
      "기능 코드",
      "기능 이름",
      "설명",
      "추가 비용",
      "상태",
      "등록일",
      "관리",
    ]);
    expect(
      screen.getByRole("cell", { name: "GALLERY_LIGHTBOX" }),
    ).toBeVisible();
    expect(screen.getByRole("cell", { name: "갤러리 확대" })).toBeVisible();
    expect(
      screen.getByRole("cell", { name: "사진을 눌러 크게 봅니다." }),
    ).toBeVisible();
    expect(screen.getByRole("cell", { name: "3,000원" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026.9.1" })).toBeVisible();
    expect(screen.getByText("등록 가능")).toHaveAttribute(
      "data-variant",
      "default",
    );
  });

  it("등록 중단 기능은 secondary 배지로 표시한다", async () => {
    useOffsetTableListMock.mockReturnValue({
      ...createTableState(),
      list: { ...pageData, items: [{ ...feature, isActive: false }] },
    });

    await renderPage();

    expect(screen.getByText("등록 중단")).toHaveAttribute(
      "data-variant",
      "secondary",
    );
  });

  it("기능 이름·추가 비용·등록일 열만 정렬할 수 있다", async () => {
    await renderPage();

    expect(
      screen.getByRole("button", { name: "기능 이름 정렬" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "추가 비용 정렬" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "등록일 정렬" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "기능 코드 정렬" })).toBeNull();
    expect(screen.queryByRole("button", { name: "설명 정렬" })).toBeNull();
    expect(screen.queryByRole("button", { name: "상태 정렬" })).toBeNull();
  });

  it("기능 코드·이름 검색을 제공한다", async () => {
    await renderPage();

    expect(
      screen.getByRole("searchbox", { name: "기능 코드 또는 이름 검색" }),
    ).toBeVisible();
  });

  it("상태 필터 선택지를 제공한다", async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("combobox", { name: "상태" }));

    expect(
      (await screen.findAllByRole("option")).map((o) => o.textContent),
    ).toEqual(["전체", "등록 가능", "등록 중단"]);
  });

  it("URL 조건으로 한 번 조회해 브라우저와 같은 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);
    const searchParams = { page: "3", q: "봄", direction: "asc" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const listKey =
      "/api/admin/premium-features?page=3&q=%EB%B4%84&direction=asc";
    listAdminPremiumFeaturesMock.mockResolvedValue({ ...pageData, page: 3 });

    await renderPage(searchParams);

    expect(listAdminPremiumFeaturesMock).toHaveBeenCalledExactlyOnceWith({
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
      "redirect:/admin/premium-features",
    );
    expect(listAdminPremiumFeaturesMock).not.toHaveBeenCalled();
  });

  it("첫 목록을 조건 없는 클라이언트 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage();

    expect(getFallback()).toStrictEqual({
      "/api/admin/premium-features?page=1": pageData,
    });
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(
      "/api/admin/premium-features?page=1",
    );
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminPremiumFeaturesMock.mockRejectedValue(new Error("DB 오류"));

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

  it("제목·설명·기능 등록 링크를 보여준다", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { name: "프리미엄 기능 목록" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("상품에 추가할 수 있는 유료 기능을 관리합니다."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "기능 등록" })).toHaveAttribute(
      "href",
      "/admin/premium-features/new",
    );
  });

  it("기능 이름은 기능 수정 페이지로 이동하는 링크이고 관리 열에는 삭제만 둔다", async () => {
    await renderPage();

    expect(screen.getByRole("link", { name: "갤러리 확대" })).toHaveAttribute(
      "href",
      "/admin/premium-features/feature-1/edit",
    );
    expect(screen.queryByRole("button", { name: "수정" })).toBeNull();
    expect(screen.queryByRole("link", { name: "연결 상품" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "갤러리 확대 삭제" }),
    ).toBeVisible();
  });

  it("삭제를 누르면 기능 이름을 보여주는 확인 창을 열고, 확인하면 행 식별자로 삭제한다", async () => {
    deletePremiumFeatureActionMock.mockResolvedValue({
      success: true,
      data: { message: "프리미엄 기능이 삭제되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("button", { name: "갤러리 확대 삭제" }));

    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("프리미엄 기능 삭제")).toBeVisible();
    expect(within(dialog).getByText("갤러리 확대")).toBeVisible();
    expect(deletePremiumFeatureActionMock).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "삭제" }));

    await waitFor(() =>
      expect(deletePremiumFeatureActionMock).toHaveBeenCalledExactlyOnceWith(
        "feature-1",
      ),
    );
  });
});
