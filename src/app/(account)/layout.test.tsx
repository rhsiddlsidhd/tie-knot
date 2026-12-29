import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/my-orders",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/client/hooks/useAuth", () => ({
  useAuth: () => ({ session: null, isLoading: false, isError: true }),
}));
vi.mock("../_hooks/useLogout", () => ({
  useLogout: () => ({ logout: vi.fn() }),
}));

import Layout from "./layout";

describe("(account) Layout", () => {
  it("공통 헤더와 페이지 내용을 사이드바 없이 보여준다", () => {
    render(<Layout>주문 페이지</Layout>);

    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("link", { name: "Tie Knot" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      header.getByRole("button", { name: "메뉴 열기" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("주문 페이지");
    expect(
      screen.queryByRole("button", { name: "Toggle Sidebar" }),
    ).not.toBeInTheDocument();
  });

  it("로그인 상태를 조회하지 못하면 헤더에 로그아웃을 보여준다", () => {
    render(<Layout>주문 페이지</Layout>);

    expect(
      within(screen.getByRole("banner")).getByRole("button", {
        name: "로그아웃",
      }),
    ).toBeInTheDocument();
  });
});
