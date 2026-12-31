import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ResumePayment } from "@/domain/checkout";

const { router, requestPaymentMock, completePaymentMock } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() },
  requestPaymentMock: vi.fn(),
  completePaymentMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/server/actions/complete-payment-action", () => ({
  completePaymentAction: completePaymentMock,
}));
vi.mock("@/client/integrations/portone/request-payment", () => ({
  requestPayment: requestPaymentMock,
}));

import { toast } from "sonner";
import { createAppStore } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { RetryCheckout } from "./RetryCheckout";

const pendingOrder: ResumePayment = {
  merchantUid: "ORDER-1",
  finalPrice: 9000,
  payMethod: "CARD",
  buyerName: "홍길동",
  buyerEmail: "buyer@example.com",
  buyerPhone: "010-1234-5678",
  title: "봄맞이 청첩장",
  productType: "digital",
  userId: "user-1",
  productId: "product-1",
  message: "",
  subCategory: "mobile-wedding-invitation",
  thumbnail: "https://res.cloudinary.com/demo/image/upload/invitation.jpg",
  originalPrice: 10000,
  discountedPrice: 9000,
  discountAmount: 1000,
  optionsTotalPrice: 0,
  quantity: 1,
  selectedFeatures: [],
};

const renderRetry = (store: ReturnType<typeof createAppStore>) =>
  render(
    <StoreProvider store={store}>
      <RetryCheckout />
    </StoreProvider>,
  );

describe("RetryCheckout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_PORTONE_STORE_ID", "store-1");
    vi.stubEnv("NEXT_PUBLIC_PORTONE_CHANNEL_KEY", "channel-1");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    sessionStorage.clear();
  });

  it("새로고침해도 미결제 주문의 요약과 재결제 버튼을 보여준다", () => {
    createAppStore().getState().setResumePayment(pendingOrder);

    // 새로고침처럼 저장된 값으로 스토어를 다시 만든다.
    renderRetry(createAppStore());

    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
    expect(screen.getByText("모바일 초대장")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "9,000원 재결제하기" }),
    ).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("재결제하면 같은 주문번호로 결제하고 홈으로 보내지 않고 완료 화면으로 이동한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "ORDER-1" });
    completePaymentMock.mockResolvedValue({
      success: true,
      data: { status: "PAID" },
    });
    const store = createAppStore();
    store.getState().setResumePayment(pendingOrder);
    const user = userEvent.setup();
    renderRetry(store);

    await user.click(
      screen.getByRole("button", { name: "9,000원 재결제하기" }),
    );

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        "/payment/success?orderId=ORDER-1",
      ),
    );
    expect(requestPaymentMock).toHaveBeenCalledWith(
      expect.objectContaining({ paymentId: "ORDER-1", totalAmount: 9000 }),
    );
    expect(store.getState().resumePayment).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("옵션이 있는 미결제 주문이면 옵션을 보여주고 저장된 결제금액 그대로 결제를 요청한다", async () => {
    requestPaymentMock.mockResolvedValue({ paymentId: "ORDER-1" });
    completePaymentMock.mockResolvedValue({
      success: true,
      data: { status: "PAID" },
    });
    const store = createAppStore();
    // 상품 9,000원과 옵션 5,000원의 합과 다른 금액이라 다시 계산하면 드러난다.
    store.getState().setResumePayment({
      ...pendingOrder,
      finalPrice: 13500,
      optionsTotalPrice: 5000,
      selectedFeatures: [
        {
          featureId: "feature-1",
          code: "GUESTBOOK",
          label: "방명록",
          price: 5000,
        },
      ],
    });
    const user = userEvent.setup();
    renderRetry(store);

    expect(screen.getByText("- 방명록")).toBeInTheDocument();
    expect(screen.getByText("옵션 총액").parentElement).toHaveTextContent(
      "+5,000원",
    );
    expect(screen.getByText("총 결제금액").parentElement).toHaveTextContent(
      "13,500원",
    );

    await user.click(
      screen.getByRole("button", { name: "13,500원 재결제하기" }),
    );

    await waitFor(() =>
      expect(requestPaymentMock).toHaveBeenCalledWith(
        expect.objectContaining({ paymentId: "ORDER-1", totalAmount: 13500 }),
      ),
    );
  });

  it("미결제 주문 없이 들어오면 알리고 홈으로 보낸다", () => {
    renderRetry(createAppStore());

    expect(toast.error).toHaveBeenCalledWith(
      "주문 정보가 없습니다. 홈으로 이동합니다.",
    );
    expect(router.replace).toHaveBeenCalledWith("/");
  });

  it("저장된 값을 읽기 전에는 이동하지 않는다", () => {
    const store = createAppStore();
    store.getState().setHasHydrated(false);

    renderRetry(store);

    expect(router.replace).not.toHaveBeenCalled();
  });
});
