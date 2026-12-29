import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
}));
vi.mock("@/client/hooks/useAuth", () => ({
  useAuth: () => ({ session: null, isLoading: false, isError: true }),
}));
vi.mock("../_hooks/useLogout", () => ({
  useLogout: () => ({ logout: vi.fn() }),
}));

import AdminLayout from "./layout";

describe("(admin) AdminLayout", () => {
  it("관리자 레이아웃은 토스트 알림 영역을 추가하지 않는다", () => {
    render(<AdminLayout>관리자 페이지</AdminLayout>);

    expect(
      screen.queryByRole("region", { name: /^Notifications/ }),
    ).not.toBeInTheDocument();
  });

  it("공통 헤더에 관리자 메뉴를, 본문에 페이지 내용만 보여준다", () => {
    render(<AdminLayout>관리자 페이지</AdminLayout>);

    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("link", { name: "Tie Knot" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      header.getByRole("list", { name: "관리자 메뉴" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main").textContent).toBe("관리자 페이지");
  });

  it("로그인 상태를 조회하지 못하면 헤더에 로그아웃을 보여준다", () => {
    render(<AdminLayout>관리자 페이지</AdminLayout>);

    expect(
      within(screen.getByRole("banner")).getByRole("button", {
        name: "로그아웃",
      }),
    ).toBeInTheDocument();
  });

  it("헤더와 본문을 함께 감싼 요소에 최소 너비 1024px를 주고 따로 스크롤하지 않는다", () => {
    render(<AdminLayout>관리자 페이지</AdminLayout>);

    const frame = screen.getByRole("banner").parentElement;
    expect(frame).toBe(screen.getByRole("main").parentElement);
    expect(frame).toHaveClass("min-w-[1024px]");
    expect(frame?.className).not.toContain("overflow");
  });
});
