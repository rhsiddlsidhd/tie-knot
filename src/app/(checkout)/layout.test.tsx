import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

const { routerReplaceMock } = vi.hoisted(() => ({
  routerReplaceMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
  usePathname: () => "/payment/success",
  useRouter: () => ({ replace: routerReplaceMock }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/client/hooks/useAuth", () => ({
  useAuth: () => ({ session: null, isLoading: false, isError: true }),
}));
vi.mock("@/server/data/auth", () => ({ verifySession: vi.fn() }));

import { StoreProvider } from "@/client/stores/StoreProvider";
import CheckoutLayout from "./layout";
import PaymentSuccessPage from "./payment/success/page";

describe("결제 구역 레이아웃", () => {
  it("저장된 주문 없이 결제 완료 화면을 새로 열면 주문 요약과 이동 없이 주문번호를 보여준다", async () => {
    const page = await PaymentSuccessPage({
      searchParams: Promise.resolve({ orderId: "order-123" }),
    });

    render(
      <StoreProvider>{await CheckoutLayout({ children: page })}</StoreProvider>,
    );

    expect(screen.getByText("order-123")).toBeInTheDocument();
    expect(screen.queryByText("주문 내역")).not.toBeInTheDocument();
    expect(
      screen.queryByText("상품 정보를 찾을 수 없습니다."),
    ).not.toBeInTheDocument();
    expect(routerReplaceMock).not.toHaveBeenCalled();
  });

  it("결제 완료 화면의 제목은 완료 안내 하나뿐이다", async () => {
    const page = await PaymentSuccessPage({
      searchParams: Promise.resolve({ orderId: "order-123" }),
    });

    render(
      <StoreProvider>{await CheckoutLayout({ children: page })}</StoreProvider>,
    );

    expect(
      screen.getAllByRole("heading", { level: 1 }).map((h1) => h1.textContent),
    ).toEqual(["결제가 완료되었습니다!"]);
  });

  it("공통 헤더를 보여주고 로그인 상태를 조회하지 못하면 로그아웃을 보여준다", async () => {
    render(
      <StoreProvider>
        {await CheckoutLayout({ children: "결제 페이지" })}
      </StoreProvider>,
    );

    const header = within(screen.getByRole("banner"));
    expect(header.getByRole("link", { name: "Tie Knot" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      header.getByRole("button", { name: "로그아웃" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("결제 페이지");
  });
});
