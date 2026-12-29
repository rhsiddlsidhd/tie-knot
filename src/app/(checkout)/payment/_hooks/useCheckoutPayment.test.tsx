import { StrictMode, startTransition, useState } from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { requestPayment } from "@/client/integrations/portone/request-payment";
import type { CreateOrderResult, ResumePayment } from "@/domain/checkout";
import type { completePaymentAction } from "@/server/actions/complete-payment-action";

const { router, requestPaymentMock, completePaymentMock } = vi.hoisted(() => ({
  router: { push: vi.fn() },
  requestPaymentMock: vi.fn<typeof requestPayment>(),
  completePaymentMock: vi.fn<typeof completePaymentAction>(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/client/integrations/portone/request-payment", () => ({
  requestPayment: requestPaymentMock,
}));
vi.mock("@/server/actions/complete-payment-action", () => ({
  completePaymentAction: completePaymentMock,
}));

import { toast } from "sonner";
import { createAppStore } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { useCheckoutPayment } from "./useCheckoutPayment";

type PaymentResponse = Awaited<ReturnType<typeof requestPayment>>;
type CompletePaymentResult = Awaited<ReturnType<typeof completePaymentAction>>;

const orderData: CreateOrderResult = {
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
};
const resumePayment: ResumePayment = {
  ...orderData,
  subCategory: "mobile-wedding-invitation",
  thumbnail: "https://res.cloudinary.com/demo/image/upload/invitation.jpg",
  originalPrice: 10000,
  discountedPrice: 9000,
  discountAmount: 1000,
  optionsTotalPrice: 0,
  quantity: 1,
  selectedFeatures: [],
};
const selection = { productId: "product-1", quantity: 1, featureIds: [] };
const otherSelection = { productId: "product-2", quantity: 3, featureIds: [] };

const approved: PaymentResponse = {
  transactionType: "PAYMENT",
  txId: "tx-1",
  paymentId: "ORDER-1",
};
const paid: CompletePaymentResult = { success: true, data: { status: "PAID" } };
const unconfirmedMessage =
  "결제를 확인하지 못했습니다. 주문 목록에서 확인해 주세요.";

const createOrderedStore = () => {
  const store = createAppStore();
  store.getState().setOrder(selection);
  return store;
};

const Checkout = () => {
  const { triggerPayment, errorMessage } = useCheckoutPayment();

  return (
    <>
      <button onClick={() => triggerPayment(orderData)}>결제하기</button>
      {errorMessage && <p>{errorMessage}</p>}
    </>
  );
};

// Next.js의 화면 이동처럼 transition으로 화면을 바꾼다.
const CheckoutWithNavigation = () => {
  const [hasLeft, setHasLeft] = useState(false);

  return (
    <>
      <button onClick={() => startTransition(() => setHasLeft(true))}>
        다른 화면으로
      </button>
      {hasLeft ? <p>다른 화면</p> : <Checkout />}
    </>
  );
};

const startPayment = async (store: ReturnType<typeof createAppStore>) => {
  const user = userEvent.setup();
  render(
    <StrictMode>
      <StoreProvider store={store}>
        <CheckoutWithNavigation />
      </StoreProvider>
    </StrictMode>,
  );
  await user.click(screen.getByRole("button", { name: "결제하기" }));

  return {
    leave: async (path: string) => {
      await user.click(screen.getByRole("button", { name: "다른 화면으로" }));
      expect(screen.getByText("다른 화면")).toBeInTheDocument();
      history.replaceState(null, "", path);
    },
  };
};

const leaveDuringConfirmation = async (
  store: ReturnType<typeof createAppStore>,
  path = "/products",
) => {
  let resolve!: (result: CompletePaymentResult) => void;
  let reject!: (error: Error) => void;
  requestPaymentMock.mockResolvedValue(approved);
  completePaymentMock.mockReturnValue(
    new Promise((resolvePromise, rejectPromise) => {
      resolve = resolvePromise;
      reject = rejectPromise;
    }),
  );
  const { leave } = await startPayment(store);
  expect(completePaymentMock).toHaveBeenCalledExactlyOnceWith("ORDER-1");
  await leave(path);

  return {
    finish: (result: CompletePaymentResult) => act(async () => resolve(result)),
    fail: (error: Error) => act(async () => reject(error)),
  };
};

describe("useCheckoutPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    history.replaceState(null, "", "/payment?productId=product-1");
    vi.stubEnv("NEXT_PUBLIC_PORTONE_STORE_ID", "store-1");
    vi.stubEnv("NEXT_PUBLIC_PORTONE_CHANNEL_KEY", "channel-1");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    sessionStorage.clear();
  });

  it("결제 성공 시 주문 정보를 비우고 /payment/success로 이동한다", async () => {
    requestPaymentMock.mockResolvedValue(approved);
    completePaymentMock.mockResolvedValue(paid);
    const store = createOrderedStore();

    await startPayment(store);

    expect(store.getState().order).toBeNull();
    expect(toast.success).toHaveBeenCalledExactlyOnceWith(
      "결제가 완료되었습니다!",
    );
    expect(router.push).toHaveBeenCalledExactlyOnceWith(
      "/payment/success?orderId=ORDER-1",
    );
  });

  it("결제에 실패하면 오류 문구를 돌려주고 주문 정보를 비우지 않는다", async () => {
    requestPaymentMock.mockResolvedValue(approved);
    completePaymentMock.mockResolvedValue({
      success: false,
      error: { status: 400, message: "결제에 실패했습니다." },
    });
    const store = createOrderedStore();

    await startPayment(store);

    expect(screen.getByText("결제에 실패했습니다.")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledExactlyOnceWith("결제에 실패했습니다.");
    expect(store.getState().order).toEqual(selection);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("확인 중 화면을 떠나면 결제가 끝나도 이동하지 않고 완료를 한 번 알린다", async () => {
    const store = createOrderedStore();
    const { finish } = await leaveDuringConfirmation(store);

    await finish(paid);

    expect(toast.success).toHaveBeenCalledExactlyOnceWith(
      "결제가 완료되었습니다!",
    );
    expect(router.push).not.toHaveBeenCalled();
    expect(store.getState().order).toBeNull();
  });

  it.each<{ name: string; result: CompletePaymentResult }>([
    {
      name: "서버가 실패를 돌려주면",
      result: {
        success: false,
        error: { status: 502, message: "결제 처리에 실패했습니다." },
      },
    },
    {
      name: "결제 완료 상태가 아니면",
      result: { success: true, data: { status: "PENDING" } },
    },
  ])(
    "떠난 뒤 $name 주문 목록에서 확인하라고 한 번 알린다",
    async ({ result }) => {
      const store = createOrderedStore();
      const { finish } = await leaveDuringConfirmation(store);

      await finish(result);

      expect(toast.error).toHaveBeenCalledExactlyOnceWith(unconfirmedMessage);
      expect(router.push).not.toHaveBeenCalled();
      expect(store.getState().order).toEqual(selection);
    },
  );

  it("떠난 뒤 확인 요청이 끊기면 주문 목록에서 확인하라고 한 번 알린다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { fail } = await leaveDuringConfirmation(createOrderedStore());

    await fail(new Error("network down"));

    expect(toast.error).toHaveBeenCalledExactlyOnceWith(unconfirmedMessage);
  });

  it("떠난 뒤 결제창을 취소하면 취소 문구를 그대로 한 번 알린다", async () => {
    let resolve!: (response: PaymentResponse) => void;
    requestPaymentMock.mockReturnValue(
      new Promise((resolvePromise) => {
        resolve = resolvePromise;
      }),
    );
    const { leave } = await startPayment(createOrderedStore());
    await leave("/products");

    await act(async () =>
      resolve({
        ...approved,
        code: "USER_CANCEL",
        message: "사용자가 결제를 취소했습니다.",
      }),
    );

    expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      "결제에 실패했습니다: 사용자가 결제를 취소했습니다.",
    );
    expect(completePaymentMock).not.toHaveBeenCalled();
  });

  it("확인 중 다른 상품을 고르면 결제가 끝나도 그 주문을 지우지 않는다", async () => {
    const store = createOrderedStore();
    const { finish } = await leaveDuringConfirmation(store, "/payment");
    store.getState().setOrder(otherSelection);

    await finish(paid);

    expect(store.getState().order).toEqual(otherSelection);
    expect(router.push).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it("재결제 확인 중 다른 상품을 고르면 결제가 끝나도 그 주문을 지우지 않는다", async () => {
    const store = createAppStore();
    store.getState().setResumePayment(resumePayment);
    const { finish } = await leaveDuringConfirmation(store);
    store.getState().setOrder(otherSelection);

    await finish(paid);

    expect(store.getState().order).toEqual(otherSelection);
  });

  it("같은 주문의 결제 화면으로 돌아왔으면 완료 화면으로 이동한다", async () => {
    const store = createOrderedStore();
    const { finish } = await leaveDuringConfirmation(
      store,
      "/payment?productId=product-1",
    );

    await finish(paid);

    expect(router.push).toHaveBeenCalledExactlyOnceWith(
      "/payment/success?orderId=ORDER-1",
    );
    expect(store.getState().order).toBeNull();
  });
});
