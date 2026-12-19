import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { useOffsetListMock } = vi.hoisted(() => ({
  useOffsetListMock: vi.fn(),
}));

vi.mock("@/client/hooks/useOffsetList", () => ({
  useOffsetList: useOffsetListMock,
}));

import {
  ADMIN_USER_SORT_KEYS,
  ADMIN_USER_STATUS_FILTERS,
  USER_ROLES,
} from "@/domain/user";
import { AdminUsersTable } from "./AdminUsersTable";

const buildTable = (overrides: Record<string, unknown> = {}) => ({
  items: [
    {
      id: "user-1",
      name: "김민준",
      email: "minjun@example.com",
      createdAt: "2026-09-01T00:00:00.000Z",
      role: "USER",
      deletedAt: null as string | null,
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
  params: { role: null, status: null } as {
    role: string | null;
    status: string | null;
  },
  setPage: vi.fn(),
  setSearch: vi.fn(),
  toggleSort: vi.fn(),
  setParam: vi.fn(),
  ...overrides,
});

afterEach(() => vi.useRealTimers());

describe("AdminUsersTable", () => {
  beforeEach(() => vi.clearAllMocks());

  it("관리자 사용자 API를 role 파라미터와 함께 조회하고 제목과 열을 렌더링한다", () => {
    useOffsetListMock.mockReturnValue(buildTable());
    render(<AdminUsersTable />);

    expect(useOffsetListMock).toHaveBeenCalledWith({
      endpoint: "/api/admin/users",
      sortKeys: ADMIN_USER_SORT_KEYS,
      params: { role: USER_ROLES, status: ADMIN_USER_STATUS_FILTERS },
    });
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["이름", "이메일", "가입일", "역할", "상태", "관리"]);
    const row = screen.getByRole("row", { name: /minjun@example.com/ });
    expect(within(row).getByText("활동중")).toBeInTheDocument();
  });

  it("역할·상태가 없으면 전체 역할과 전체 상태를 선택한다", () => {
    useOffsetListMock.mockReturnValue(buildTable());
    render(<AdminUsersTable />);

    expect(
      within(screen.getByRole("combobox", { name: "역할 필터" })).getByText(
        "전체 역할",
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("combobox", { name: "상태 필터" })).getByText(
        "전체 상태",
      ),
    ).toBeInTheDocument();
  });

  it("검색어 없이 회원이 없으면 빈 목록 문구를 보여준다", () => {
    useOffsetListMock.mockReturnValue(buildTable({ items: [] }));
    render(<AdminUsersTable />);

    expect(screen.getByText("회원이 없습니다")).toBeInTheDocument();
  });

  it("역할 필터를 고르면 role 파라미터를 바꾸고 전체로 돌리면 지운다", async () => {
    const table = buildTable({ params: { role: "USER" } });
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    render(<AdminUsersTable />);

    const combobox = screen.getByRole("combobox", { name: "역할 필터" });
    expect(within(combobox).getByText("일반회원")).toBeInTheDocument();

    await user.click(combobox);
    await user.click(await screen.findByRole("option", { name: "관리자" }));
    await user.click(combobox);
    await user.click(await screen.findByRole("option", { name: "전체 역할" }));

    expect(table.setParam).toHaveBeenNthCalledWith(1, "role", "ADMIN");
    expect(table.setParam).toHaveBeenNthCalledWith(2, "role", null);
  });

  it("상태 필터를 고르면 status 파라미터를 바꾼다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    render(<AdminUsersTable />);

    await user.click(screen.getByRole("combobox", { name: "상태 필터" }));
    await user.click(await screen.findByRole("option", { name: "탈퇴" }));

    expect(table.setParam).toHaveBeenCalledWith("status", "withdrawn");
  });

  it("이름·가입일 열로 정렬을 바꾼다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    render(<AdminUsersTable />);

    await user.click(screen.getByRole("button", { name: "이름 정렬" }));
    await user.click(screen.getByRole("button", { name: "가입일 정렬" }));

    expect(table.toggleSort).toHaveBeenNthCalledWith(1, "name");
    expect(table.toggleSort).toHaveBeenNthCalledWith(2, "createdAt");
  });

  it("페이지 버튼을 누르면 해당 페이지로 이동한다", async () => {
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    const user = userEvent.setup();
    render(<AdminUsersTable />);

    await user.click(screen.getByRole("button", { name: "다음 페이지" }));

    expect(table.setPage).toHaveBeenCalledWith(2);
  });

  it("검색어를 입력하면 debounce 뒤 검색을 반영한다", () => {
    vi.useFakeTimers();
    const table = buildTable();
    useOffsetListMock.mockReturnValue(table);
    render(<AdminUsersTable />);

    fireEvent.change(screen.getByRole("searchbox", { name: "사용자 검색" }), {
      target: { value: "minjun" },
    });
    act(() => vi.advanceTimersByTime(300));

    expect(table.setSearch).toHaveBeenCalledWith("minjun");
  });

  it("검색어가 있는데 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    useOffsetListMock.mockReturnValue(
      buildTable({ items: [], q: "없는 검색어" }),
    );
    render(<AdminUsersTable />);

    expect(screen.getByText("조건에 맞는 결과가 없습니다")).toBeInTheDocument();
  });

  it("상태 필터만 걸린 채 항목이 없으면 조건 결과 없음 문구를 보여준다", () => {
    useOffsetListMock.mockReturnValue(
      buildTable({ items: [], params: { role: null, status: "withdrawn" } }),
    );
    render(<AdminUsersTable />);

    expect(screen.getByText("조건에 맞는 결과가 없습니다")).toBeInTheDocument();
  });
});
