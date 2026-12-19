import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { verifySessionMock } = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
}));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("./_components/AdminOrdersTable", () => ({
  AdminOrdersTable: () => <div>주문 테이블</div>,
}));

import OrdersPage from "./page";

describe("관리자 주문 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
  });

  it("ADMIN 권한을 확인한 뒤 주문 테이블을 렌더링한다", async () => {
    render(await OrdersPage());

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(screen.getByText("주문 테이블")).toBeInTheDocument();
  });

  it("인증에 실패하면(verifySession이 throw) 테이블을 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(OrdersPage()).rejects.toThrow("redirect");
  });

  it("제목과 설명을 보여준다", async () => {
    render(await OrdersPage());

    expect(screen.getByText("주문 상태를 확인하고 관리합니다.")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "주문 관리" }),
    ).toBeInTheDocument();
  });
});
