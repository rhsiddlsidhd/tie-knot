import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { logoutMock, useAuthMock } = vi.hoisted(() => ({
  logoutMock: vi.fn(),
  useAuthMock: vi.fn(),
}));

vi.mock("@/client/hooks/useAuth", () => ({
  useAuth: useAuthMock,
}));
vi.mock("../_hooks/useLogout", () => ({
  useLogout: () => ({ logout: logoutMock }),
}));

import { AccountMenu } from "./AccountMenu";

describe("AccountMenu", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthMock.mockReturnValue({
      session: { role: "USER", email: "a@b.com", userId: "user-1" },
      isLoading: false,
      isError: false,
    });
  });

  it("사용자 메뉴 버튼에 접근 가능한 이름을 제공한다", () => {
    render(<AccountMenu />);

    expect(
      screen.getByRole("button", { name: "사용자 메뉴" }),
    ).toBeInTheDocument();
  });

  it("사용자 메뉴에 프로필과 주문 아이콘을 표시한다", async () => {
    const user = userEvent.setup();
    render(<AccountMenu />);
    await user.click(screen.getByRole("button", { name: "사용자 메뉴" }));

    expect(
      screen.getByRole("menuitem", { name: "프로필" }).querySelector("svg"),
    ).toHaveClass("lucide-user");
    expect(
      screen.getByRole("menuitem", { name: "주문 정보" }).querySelector("svg"),
    ).toHaveClass("lucide-shopping-cart");
  });

  it.each([
    { role: "USER", names: ["프로필", "주문 정보", "로그아웃"] },
    { role: "ADMIN", names: ["대시보드", "프로필", "주문 정보", "로그아웃"] },
  ])("$role 계정의 메뉴 항목을 순서대로 보여준다", async ({ role, names }) => {
    useAuthMock.mockReturnValue({
      session: { role, email: "a@b.com", userId: "user-1" },
      isLoading: false,
      isError: false,
    });
    const user = userEvent.setup();
    render(<AccountMenu />);
    await user.click(screen.getByRole("button", { name: "사용자 메뉴" }));

    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(names);
  });

  it("로그아웃 클릭 시 useLogout의 logout을 호출한다", async () => {
    const user = userEvent.setup();
    render(<AccountMenu />);

    await user.click(screen.getByRole("button"));
    await user.click(screen.getByText("로그아웃"));

    expect(logoutMock).toHaveBeenCalledOnce();
  });
});
