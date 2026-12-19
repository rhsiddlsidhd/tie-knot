import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { useOffsetListMock, deletePremiumFeatureMock } = vi.hoisted(() => ({
  useOffsetListMock: vi.fn(),
  deletePremiumFeatureMock: vi.fn(),
}));

vi.mock("@/client/hooks/useOffsetList", () => ({
  useOffsetList: useOffsetListMock,
}));
vi.mock("@/server/actions/delete-premium-feature-action", () => ({
  deletePremiumFeatureAction: deletePremiumFeatureMock,
}));

import {
  ADMIN_PREMIUM_FEATURE_SORT_KEYS,
  ADMIN_PREMIUM_FEATURE_STATUS_FILTERS,
} from "@/domain/premium-feature";
import { createAppStore } from "@/client/stores/create-app-store";
import type { AppStoreApi } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { PremiumFeaturesTable } from "./PremiumFeaturesTable";

const buildTable = (overrides: Record<string, unknown> = {}) => ({
  items: [
    {
      _id: "feature-1",
      code: "GALLERY_LIGHTBOX",
      label: "갤러리 확대 보기",
      description: "사진을 크게 볼 수 있습니다.",
      additionalPrice: 3000,
      isActive: true,
      createdAt: "2026-09-01T00:00:00.000Z",
    },
  ],
  pageInfo: { total: 21, totalPages: 3 },
  isLoading: false,
  isValidating: false,
  error: undefined as { message: string } | undefined,
  mutate: vi.fn(),
  page: 1,
  q: "",
  sortState: null as { key: string; direction: "asc" | "desc" } | null,
  params: { status: null } as { status: string | null },
  setPage: vi.fn(),
  setSearch: vi.fn(),
  toggleSort: vi.fn(),
  setParam: vi.fn(),
  ...overrides,
});

let testStore: AppStoreApi;

const renderTable = () =>
  render(
    <StoreProvider store={testStore}>
      <PremiumFeaturesTable />
    </StoreProvider>,
  );

afterEach(() => vi.useRealTimers());

describe("PremiumFeaturesTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    testStore = createAppStore();
  });

  it("프리미엄 기능 API를 조회하고 열을 렌더링한다", () => {
    useOffsetListMock.mockReturnValue(buildTable());
    renderTable();

    expect(useOffsetListMock).toHaveBeenCalledWith({
      endpoint: "/api/admin/premium-features",
      sortKeys: ADMIN_PREMIUM_FEATURE_SORT_KEYS,
      params: { status: ADMIN_PREMIUM_FEATURE_STATUS_FILTERS },
    });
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
    expect(screen.getByText("+3,000원")).toBeInTheDocument();
  });

  it("status가 없으면 전체 상태를 선택한다", () => {
    useOffsetListMock.mockReturnValue(buildTable());
    renderTable();

    const combobox = screen.getByRole("combobox", { name: "상태 필터" });
    expect(within(combobox).getByText("전체 상태")).toBeInTheDocument();
  });

  it("상태 필터를 고르면 status 파라미터를 바꾼다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole("combobox", { name: "상태 필터" }));
    await user.click(await screen.findByRole("option", { name: "등록 중단" }));

    expect(table.setParam).toHaveBeenCalledWith("status", "inactive");
  });

  it("기능 이름·추가 비용·등록일 열로 정렬을 바꾼다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole("button", { name: "기능 이름 정렬" }));
    await user.click(screen.getByRole("button", { name: "추가 비용 정렬" }));
    await user.click(screen.getByRole("button", { name: "등록일 정렬" }));

    expect(table.toggleSort.mock.calls).toEqual([
      ["label"],
      ["additionalPrice"],
      ["createdAt"],
    ]);
  });

  it("페이지 버튼을 누르면 해당 페이지로 이동한다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole("button", { name: "2페이지" }));

    expect(table.setPage).toHaveBeenCalledWith(2);
  });

  it("검색어를 입력하면 debounce 뒤 검색을 반영한다", () => {
    vi.useFakeTimers();
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    renderTable();

    fireEvent.change(screen.getByRole("searchbox", { name: "기능 검색" }), {
      target: { value: "갤러리" },
    });
    act(() => vi.advanceTimersByTime(300));

    expect(table.setSearch).toHaveBeenCalledWith("갤러리");
  });

  it("기능을 삭제하면 목록을 다시 조회한다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    deletePremiumFeatureMock.mockResolvedValue({
      success: true,
      data: { message: "프리미엄 기능이 삭제되었습니다." },
    });
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole("button", { name: "기능 삭제" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "삭제",
      }),
    );

    expect(deletePremiumFeatureMock).toHaveBeenCalledWith("feature-1");
    expect(table.mutate).toHaveBeenCalledOnce();
  });

  it("수정 모달에 목록 갱신 callback을 넘긴다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    renderTable();

    await user.click(screen.getByRole("button", { name: "기능 수정" }));
    const props = testStore.getState().props as { onRefreshed: () => void };
    props.onRefreshed();

    expect(testStore.getState().adminModalType).toBe("EDIT-PREMIUMFEATURE");
    expect(table.mutate).toHaveBeenCalledOnce();
  });

  it("검색어가 있는데 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    useOffsetListMock.mockReturnValue(
      buildTable({ items: [], q: "없는 검색어" }),
    );
    renderTable();

    expect(screen.getByText("조건에 맞는 결과가 없습니다")).toBeInTheDocument();
  });

  it("상태 필터만 걸린 채 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    useOffsetListMock.mockReturnValue(
      buildTable({ items: [], params: { status: "inactive" } }),
    );
    renderTable();

    expect(screen.getByText("조건에 맞는 결과가 없습니다")).toBeInTheDocument();
  });
});
