import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/server/data/auth", () => ({ verifySession: vi.fn() }));
vi.mock("./_components/CheckoutFormSection", () => ({
  CheckoutFormSection: () => <p>결제 폼</p>,
}));
vi.mock("@/client/hooks/useCheckoutData", () => ({
  useCheckoutData: () => ({ data: null, loading: true, error: null }),
}));

import PaymentPage from "./page";

describe("결제 페이지", () => {
  it("결제 폼과 주문 요약을 함께 렌더링한다", async () => {
    render(await PaymentPage());

    expect(screen.getByText("결제 폼")).toBeInTheDocument();
    expect(screen.getByText("주문 정보를 불러오는 중...")).toBeInTheDocument();
  });
});
