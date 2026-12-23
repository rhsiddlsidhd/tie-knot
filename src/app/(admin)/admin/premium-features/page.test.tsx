import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

import type * as UseOffsetTableListModule from "@/client/hooks/useOffsetTableList";
import { createAppStore } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";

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
      value: { cacheData: Record<string, unknown> };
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

const feature = {
  _id: "feature-1",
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

const renderPage = async (
  searchParams: Record<string, string> = {},
  store = createAppStore(),
) =>
  render(
    <StoreProvider store={store}>
      {await PremiumFeaturesPage({
        searchParams: Promise.resolve(searchParams),
      })}
    </StoreProvider>,
  );

const getCachedData = () => swrConfigMock.mock.calls[0]?.[0].value.cacheData;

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
    useOffsetTableListMock.mockReturnValue(createList());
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
      ...createList(),
      data: { ...pageData, items: [{ ...feature, isActive: false }] },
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

  it("URL 조건을 정규화한 요청 키로 첫 목록을 cacheData에 담는다", async () => {
    await renderPage({
      page: "02",
      q: " gallery ",
      status: "inactive",
      sort: "additionalPrice",
    });

    expect(getCachedData()).toStrictEqual({
      "/api/admin/premium-features?page=2&q=gallery&sort=additionalPrice&direction=desc&status=inactive":
        pageData,
    });
  });

  it("URL의 조건으로 조회한 결과를 cacheData에 담는다", async () => {
    // 서버 조회 입력을 응답에 그대로 싣는 stub. JSON은 undefined 값을 생략한다.
    listAdminPremiumFeaturesMock.mockImplementation(async (input) => ({
      ...pageData,
      items: [{ ...feature, label: JSON.stringify(input) }],
    }));

    await renderPage({ page: "2", status: "active", direction: "asc" });

    const [cachedPage] = Object.values(
      getCachedData() ?? {},
    ) as (typeof pageData)[];
    expect(JSON.parse(cachedPage?.items[0]?.label ?? "{}")).toStrictEqual({
      page: 2,
      status: "active",
      direction: "asc",
    });
  });

  it("같은 URL에서 서버 cacheData 키와 클라이언트 SWR 키가 일치한다", async () => {
    const searchParams = { page: "02", q: " a b ", status: "active" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage(searchParams);

    const [cacheKey] = Object.keys(getCachedData() ?? {});
    expect(useSWRMock.mock.calls[0]?.[0]).toBe(cacheKey);
    expect(cacheKey).toBe(
      "/api/admin/premium-features?page=2&q=a+b&status=active",
    );
  });

  it("검색어가 101자면 서버 조회 결과 없이 표를 렌더링한다", async () => {
    await renderPage({ q: "가".repeat(101) });

    expect(getCachedData()).toBeUndefined();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminPremiumFeaturesMock.mockRejectedValue(new Error("DB 오류"));

    await expect(
      PremiumFeaturesPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("DB 오류");
  });

  it("인증에 실패하면(verifySession이 throw) 표를 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(
      PremiumFeaturesPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("redirect");
  });

  it.each([
    { isFiltered: false, message: "등록된 프리미엄 기능이 없습니다" },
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

  it("수정을 누르면 행 데이터로 프리미엄 기능 수정 모달을 연다", async () => {
    const store = createAppStore();
    await renderPage({}, store);

    await userEvent.click(screen.getByRole("button", { name: "수정" }));

    expect(store.getState()).toMatchObject({
      adminModalIsOpen: true,
      adminModalType: "EDIT-PREMIUMFEATURE",
      props: { premiumFeature: feature },
    });
  });

  it("삭제를 누르면 기능 이름을 보여주는 확인 창을 열고, 확인하면 행 식별자로 삭제한다", async () => {
    deletePremiumFeatureActionMock.mockResolvedValue({
      success: true,
      data: { message: "프리미엄 기능이 삭제되었습니다." },
    });
    const user = userEvent.setup();
    await renderPage();

    await user.click(screen.getByRole("button", { name: "삭제" }));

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

  it("연결 상품 링크는 기능별 상품 연결 화면으로 이동한다", async () => {
    await renderPage();

    expect(screen.getByRole("link", { name: "연결 상품" })).toHaveAttribute(
      "href",
      "/admin/premium-features/feature-1/products",
    );
  });
});
