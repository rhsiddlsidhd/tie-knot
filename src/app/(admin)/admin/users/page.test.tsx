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
  listAdminUsersMock,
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
  listAdminUsersMock: vi.fn(),
  useOffsetTableListMock: vi.fn(),
}));
vi.mock("swr", () => ({
  default: useSWRMock,
  SWRConfig: swrConfigMock,
  useSWRConfig: () => ({ mutate: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/users",
  useSearchParams: () => navigationMocks.searchParams,
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));
vi.mock("@/client/fetcher", () => ({ fetcher: vi.fn() }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/user", () => ({ listAdminUsers: listAdminUsersMock }));
vi.mock("@/client/hooks/useOffsetTableList", () => ({
  useOffsetTableList: useOffsetTableListMock,
}));

import UsersPage from "./page";

// Next.js가 페이지에 전달하는 조건을 그대로 넘겨, 페이지가 읽지 않는지 확인한다.
const Page: (props: {
  searchParams: Promise<Record<string, string>>;
}) => Promise<ReactNode> = UsersPage;

const user = {
  id: "u1",
  name: "김철수",
  email: "chulsoo@example.com",
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
  role: "USER",
  status: "active",
};

const pageData = {
  items: [user],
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

describe("관리자 사용자 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigationMocks.searchParams = new URLSearchParams();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listAdminUsersMock.mockResolvedValue(pageData);
    useOffsetTableListMock.mockReturnValue(createTableState());
    useSWRMock.mockReturnValue({
      data: pageData,
      error: undefined,
      isLoading: false,
      isValidating: false,
      mutate: vi.fn(),
    });
  });

  it("ADMIN 권한을 확인한 뒤 사용자 표를 렌더링하고 관리 열은 없다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(
      screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["이름", "이메일", "가입일", "역할", "상태"]);
    expect(screen.getByRole("cell", { name: user.name })).toBeVisible();
    expect(screen.getByRole("cell", { name: user.email })).toBeVisible();
    expect(screen.getByRole("cell", { name: "2026.9.1" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "일반회원" })).toBeVisible();
    expect(screen.getByRole("cell", { name: "활동중" })).toBeVisible();
    expect(screen.getByText("활동중")).toHaveAttribute(
      "data-variant",
      "default",
    );
    expect(screen.queryByRole("button", { name: "사용자 메뉴" })).toBeNull();
  });

  it("탈퇴 상태 배지는 secondary 모양으로 표시한다", async () => {
    useOffsetTableListMock.mockReturnValue({
      ...createTableState(),
      list: {
        ...pageData,
        items: [{ ...user, role: "ADMIN", status: "withdrawn" }],
      },
    });

    await renderPage();

    expect(screen.getByText("관리자")).toBeVisible();
    expect(screen.getByText("탈퇴")).toHaveAttribute(
      "data-variant",
      "secondary",
    );
  });

  it("이름과 가입일 열만 정렬할 수 있다", async () => {
    await renderPage();

    expect(screen.getByRole("button", { name: "이름 정렬" })).toBeVisible();
    expect(screen.getByRole("button", { name: "가입일 정렬" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "이메일 정렬" })).toBeNull();
    expect(screen.queryByRole("button", { name: "역할 정렬" })).toBeNull();
    expect(screen.queryByRole("button", { name: "상태 정렬" })).toBeNull();
  });

  it("이름·이메일 검색을 제공한다", async () => {
    await renderPage();

    expect(
      screen.getByRole("searchbox", { name: "이름 또는 이메일 검색" }),
    ).toBeVisible();
  });

  it.each([
    { label: "역할", options: ["전체", "일반회원", "관리자"] },
    { label: "상태", options: ["전체", "활동중", "탈퇴"] },
  ])("$label 필터 선택지를 제공한다", async ({ label, options }) => {
    const userAction = userEvent.setup();
    await renderPage();

    await userAction.click(screen.getByRole("combobox", { name: label }));

    expect(
      (await screen.findAllByRole("option")).map((o) => o.textContent),
    ).toEqual(options);
  });

  it("URL 조건으로 한 번 조회해 브라우저와 같은 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);
    const searchParams = { page: "3", q: "봄", direction: "asc" };
    navigationMocks.searchParams = new URLSearchParams(searchParams);
    const listKey = "/api/admin/users?page=3&q=%EB%B4%84&direction=asc";
    listAdminUsersMock.mockResolvedValue({ ...pageData, page: 3 });

    await renderPage(searchParams);

    expect(listAdminUsersMock).toHaveBeenCalledExactlyOnceWith({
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
      "redirect:/admin/users",
    );
    expect(listAdminUsersMock).not.toHaveBeenCalled();
  });

  it("첫 목록을 조건 없는 클라이언트 SWR 키의 fallback으로 제공한다", async () => {
    const actual = await vi.importActual<typeof UseOffsetTableListModule>(
      "@/client/hooks/useOffsetTableList",
    );
    useOffsetTableListMock.mockImplementation(actual.useOffsetTableList);

    await renderPage();

    expect(getFallback()).toStrictEqual({
      "/api/admin/users?page=1": pageData,
    });
    expect(useSWRMock.mock.calls[0]?.[0]).toBe("/api/admin/users?page=1");
  });

  it("목록 조회가 실패하면 오류를 그대로 전파한다", async () => {
    listAdminUsersMock.mockRejectedValue(new Error("DB 오류"));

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

  it("제목을 보여준다", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { name: "회원 관리" }),
    ).toBeInTheDocument();
  });
});
