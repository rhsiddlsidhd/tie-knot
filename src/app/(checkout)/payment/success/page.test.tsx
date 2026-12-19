import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const { redirectMock, verifySessionMock } = vi.hoisted(() => ({
  redirectMock: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
  verifySessionMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/server/data/auth", () => ({
  verifySession: verifySessionMock,
}));

import PaymentSuccessPage from "./page";

describe("결제 성공 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("orderId가 없으면 홈으로 redirect하고 성공 화면을 렌더링하지 않는다", async () => {
    await expect(
      PaymentSuccessPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("NEXT_REDIRECT");

    expect(redirectMock).toHaveBeenCalledWith("/");
  });

  it("orderId가 있으면 주문번호를 표시한다", async () => {
    render(
      await PaymentSuccessPage({
        searchParams: Promise.resolve({ orderId: "order-1" }),
      }),
    );

    expect(screen.getByText("order-1")).toBeInTheDocument();
    expect(redirectMock).not.toHaveBeenCalled();
  });
  it("주문번호와 안내 문구를 렌더링한다", async () => {
    render(
      await PaymentSuccessPage({
        searchParams: Promise.resolve({ orderId: "order-123" }),
      }),
    );

    expect(screen.getByText("결제가 완료되었습니다!")).toBeInTheDocument();
    expect(screen.getByText("order-123")).toBeInTheDocument();
  });

  it("홈으로 이동/주문 내역 확인 링크를 렌더링한다", async () => {
    render(
      await PaymentSuccessPage({
        searchParams: Promise.resolve({ orderId: "order-123" }),
      }),
    );

    expect(screen.getByRole("link", { name: /홈으로 이동/ })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("link", { name: /주문 내역 확인/ }),
    ).toHaveAttribute("href", "/my-orders");
  });
});
