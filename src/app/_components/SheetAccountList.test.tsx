import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { logoutMock, useAuthMock } = vi.hoisted(() => ({
  logoutMock: vi.fn(),
  useAuthMock: vi.fn(),
}));

vi.mock("@/client/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("../_hooks/useLogout", () => ({
  useLogout: () => ({ logout: logoutMock }),
}));

import { Sheet, SheetContent, SheetTitle } from "@/ui/components/ui/sheet";
import { SheetAccountList } from "./SheetAccountList";

// SheetClose는 Dialog 컨텍스트를 요구한다 — 실제 Sheet 안에서 렌더한다.
const renderInSheet = (isLoginRequired = false) => {
  render(
    <Sheet defaultOpen>
      <SheetContent aria-describedby={undefined}>
        <SheetTitle>메뉴</SheetTitle>
        <SheetAccountList isLoginRequired={isLoginRequired} />
      </SheetContent>
    </Sheet>,
  );
  return screen.getByRole("region", { name: "내 계정" });
};

const readItemNames = (region: HTMLElement) =>
  [...region.querySelectorAll("a, button")].map((item) => item.textContent);

describe("SheetAccountList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("불러오는 중이면 Skeleton만 보여준다", () => {
    useAuthMock.mockReturnValue({
      session: null,
      isLoading: true,
      isError: false,
    });

    const region = renderInSheet();

    expect(region.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();
    expect(readItemNames(region)).toEqual([]);
  });

  it("로그인 전이면 로그인만 보여주고, 누르면 서랍이 닫힌다", async () => {
    useAuthMock.mockReturnValue({
      session: null,
      isLoading: false,
      isError: false,
    });
    const user = userEvent.setup();

    const region = renderInSheet();

    expect(readItemNames(region)).toEqual(["로그인"]);
    const link = within(region).getByRole("link", { name: "로그인" });
    expect(link).toHaveAttribute("href", "/login");
    await user.click(link);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    { role: "USER", names: ["프로필", "주문 정보", "로그아웃"] },
    { role: "ADMIN", names: ["대시보드", "프로필", "주문 정보", "로그아웃"] },
  ])("$role 계정의 항목을 순서대로 보여준다", ({ role, names }) => {
    useAuthMock.mockReturnValue({
      session: { role, email: "a@b.com", userId: "user-1" },
      isLoading: false,
      isError: false,
    });

    expect(readItemNames(renderInSheet())).toEqual(names);
  });

  it("주문 정보를 누르면 서랍이 닫힌다", async () => {
    useAuthMock.mockReturnValue({
      session: { role: "USER", email: "a@b.com", userId: "user-1" },
      isLoading: false,
      isError: false,
    });
    const user = userEvent.setup();

    const link = within(renderInSheet()).getByRole("link", {
      name: "주문 정보",
    });
    expect(link).toHaveAttribute("href", "/my-orders");
    await user.click(link);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("로그아웃을 누르면 로그아웃하고 서랍이 닫힌다", async () => {
    useAuthMock.mockReturnValue({
      session: { role: "USER", email: "a@b.com", userId: "user-1" },
      isLoading: false,
      isError: false,
    });
    const user = userEvent.setup();

    await user.click(
      within(renderInSheet()).getByRole("button", { name: "로그아웃" }),
    );

    expect(logoutMock).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // SWR이 실패한 조회를 다시 시도하는 동안에는 isLoading도 true다.
  it.each([
    { isLoginRequired: false, isLoading: false, names: ["로그인"] },
    { isLoginRequired: false, isLoading: true, names: ["로그인"] },
    { isLoginRequired: true, isLoading: false, names: ["로그아웃"] },
    { isLoginRequired: true, isLoading: true, names: ["로그아웃"] },
  ])(
    "조회에 실패하면 $names만 보여준다 (isLoginRequired: $isLoginRequired, isLoading: $isLoading)",
    ({ isLoginRequired, isLoading, names }) => {
      useAuthMock.mockReturnValue({ session: null, isLoading, isError: true });

      expect(readItemNames(renderInSheet(isLoginRequired))).toEqual(names);
    },
  );
});
