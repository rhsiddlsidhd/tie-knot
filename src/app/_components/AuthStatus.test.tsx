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

import { AuthStatus } from "./AuthStatus";

describe("AuthStatus", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("불러오는 중이면 Skeleton만 보여준다", () => {
    useAuthMock.mockReturnValue({
      session: null,
      isLoading: true,
      isError: false,
    });

    const { container } = render(<AuthStatus isLoginRequired={false} />);

    expect(
      container.querySelector('[data-slot="skeleton"]'),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it.each([{ isLoginRequired: false }, { isLoginRequired: true }])(
    "로그인 전이면 로그인 링크를 보여준다 (isLoginRequired: $isLoginRequired)",
    ({ isLoginRequired }) => {
      useAuthMock.mockReturnValue({
        session: null,
        isLoading: false,
        isError: false,
      });

      render(<AuthStatus isLoginRequired={isLoginRequired} />);

      expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute(
        "href",
        "/login",
      );
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    },
  );

  it.each(["USER", "ADMIN"])("%s 계정이면 사용자 메뉴를 보여준다", (role) => {
    useAuthMock.mockReturnValue({
      session: { role, email: "a@b.com", userId: "user-1" },
      isLoading: false,
      isError: false,
    });

    render(<AuthStatus isLoginRequired={false} />);

    expect(
      screen.getByRole("button", { name: "사용자 메뉴" }),
    ).toBeInTheDocument();
  });

  // SWR이 실패한 조회를 다시 시도하는 동안에는 isLoading도 true다.
  describe.each([{ isLoading: false }, { isLoading: true }])(
    "조회에 실패하고 isLoading이 $isLoading이면",
    ({ isLoading }) => {
      beforeEach(() => {
        useAuthMock.mockReturnValue({
          session: null,
          isLoading,
          isError: true,
        });
      });

      it("로그인이 필요 없는 화면에서는 로그인 링크를 보여준다", () => {
        render(<AuthStatus isLoginRequired={false} />);

        expect(
          screen.getByRole("link", { name: "로그인" }),
        ).toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
      });

      it("로그인이 필요한 화면에서는 로그아웃 버튼으로 로그아웃한다", async () => {
        const user = userEvent.setup();
        render(<AuthStatus isLoginRequired />);

        await user.click(screen.getByRole("button", { name: "로그아웃" }));

        expect(logoutMock).toHaveBeenCalledOnce();
        expect(screen.queryByRole("link")).not.toBeInTheDocument();
      });
    },
  );
});
