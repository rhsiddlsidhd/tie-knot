import { StrictMode, startTransition, useState } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { completePaymentAction } from "@/server/actions/complete-payment-action";

const { completePaymentMock, router } = vi.hoisted(() => ({
  completePaymentMock: vi.fn<typeof completePaymentAction>(),
  router: { replace: vi.fn() },
}));

vi.mock("@/server/actions/complete-payment-action", () => ({
  completePaymentAction: completePaymentMock,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { toast } from "sonner";
import { createAppStore } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { PaymentResult } from "./PaymentResult";

type CompletePaymentResult = Awaited<ReturnType<typeof completePaymentAction>>;

const paid: CompletePaymentResult = { success: true, data: { status: "PAID" } };
const selection = { productId: "product-1", quantity: 1 };
const otherSelection = { productId: "product-2", quantity: 3 };

const createOrderedStore = () => {
  const store = createAppStore();
  store.getState().setOrder(selection);
  return store;
};

const renderResult = (store: ReturnType<typeof createAppStore>) =>
  render(
    <StoreProvider store={store}>
      <PaymentResult />
    </StoreProvider>,
  );

// Next.js의 화면 이동처럼 transition으로 화면을 바꾼다. unmount()를 직접 부르면 결제 확인이
// 화면 이동을 막는 문제가 드러나지 않는다.
const ResultWithNavigation = () => {
  const [hasLeft, setHasLeft] = useState(false);

  return (
    <>
      <button onClick={() => startTransition(() => setHasLeft(true))}>
        다른 화면으로
      </button>
      {hasLeft ? <p>다른 화면</p> : <PaymentResult />}
    </>
  );
};

const leaveDuringConfirmation = async (
  store: ReturnType<typeof createAppStore>,
  path = "/products",
) => {
  let resolve!: (result: CompletePaymentResult) => void;
  let reject!: (error: Error) => void;
  completePaymentMock.mockReturnValue(
    new Promise((resolvePromise, rejectPromise) => {
      resolve = resolvePromise;
      reject = rejectPromise;
    }),
  );
  const user = userEvent.setup();
  render(
    <StoreProvider store={store}>
      <ResultWithNavigation />
    </StoreProvider>,
  );
  expect(completePaymentMock).toHaveBeenCalledTimes(1);

  await user.click(screen.getByRole("button", { name: "다른 화면으로" }));
  expect(screen.getByText("다른 화면")).toBeInTheDocument();
  history.replaceState(null, "", path);

  return {
    finish: (result: CompletePaymentResult) => act(async () => resolve(result)),
    fail: (error: Error) => act(async () => reject(error)),
  };
};

describe("PaymentResult", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    history.replaceState(null, "", "/payment/result?paymentId=ORDER-1");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("주소의 paymentId로 결제를 완료하고 성공 페이지로 이동한다", async () => {
    completePaymentMock.mockResolvedValue(paid);
    const store = createOrderedStore();

    renderResult(store);

    expect(screen.getByText("결제를 확인하고 있습니다")).toBeInTheDocument();
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledExactlyOnceWith(
        "/payment/success?orderId=ORDER-1",
      ),
    );
    expect(completePaymentMock).toHaveBeenCalledExactlyOnceWith("ORDER-1");
    expect(store.getState().paymentStatus).toBe("PAID");
    expect(store.getState().order).toBeNull();
    // 완료 화면을 불러오는 동안 다른 화면으로 가도 결과를 알 수 있어야 한다.
    expect(toast.success).toHaveBeenCalledExactlyOnceWith(
      "결제가 완료되었습니다!",
    );
  });

  it("effect가 두 번 실행돼도 한 번만 확인하고 성공 페이지로 이동한다", async () => {
    completePaymentMock.mockResolvedValue(paid);

    render(
      <StrictMode>
        <StoreProvider store={createOrderedStore()}>
          <PaymentResult />
        </StoreProvider>
      </StrictMode>,
    );

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledExactlyOnceWith(
        "/payment/success?orderId=ORDER-1",
      ),
    );
    expect(completePaymentMock).toHaveBeenCalledTimes(1);
  });

  it("결제 완료가 실패하면 서버의 안전한 오류 메시지를 표시한다", async () => {
    completePaymentMock.mockResolvedValue({
      success: false,
      error: {
        status: 502,
        message: "결제 처리에 실패했습니다.",
      },
    });
    const store = createOrderedStore();

    renderResult(store);

    expect(
      await screen.findByText("결제 처리에 실패했습니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "주문 내역 확인" }),
    ).toHaveAttribute("href", "/my-orders");
    expect(router.replace).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(store.getState().order).toEqual(selection);
  });

  it("주소에 paymentId가 없으면 결제 완료를 호출하지 않고 오류를 표시한다", () => {
    history.replaceState(null, "", "/payment/result");
    render(
      <StoreProvider store={createAppStore()}>
        <PaymentResult />
      </StoreProvider>,
    );

    expect(
      screen.getByText("결제 정보가 올바르지 않습니다."),
    ).toBeInTheDocument();
    expect(completePaymentMock).not.toHaveBeenCalled();
  });

  it("확인 중 다른 화면으로 가면 바로 바뀌고, 결제가 끝나도 이동하지 않고 한 번 알린다", async () => {
    const store = createOrderedStore();
    const { finish } = await leaveDuringConfirmation(store);

    await finish(paid);

    expect(toast.success).toHaveBeenCalledExactlyOnceWith(
      "결제가 완료되었습니다!",
    );
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByText("다른 화면")).toBeInTheDocument();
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

      expect(toast.error).toHaveBeenCalledExactlyOnceWith(
        "결제를 확인하지 못했습니다. 주문 목록에서 확인해 주세요.",
      );
      expect(router.replace).not.toHaveBeenCalled();
      expect(store.getState().order).toEqual(selection);
    },
  );

  it("떠난 뒤 확인 요청이 끊기면 주문 목록에서 확인하라고 한 번 알린다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { fail } = await leaveDuringConfirmation(createOrderedStore());

    await fail(new Error("network down"));

    expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      "결제를 확인하지 못했습니다. 주문 목록에서 확인해 주세요.",
    );
  });

  it("확인 중 다른 상품을 고르면 결제가 끝나도 그 주문을 지우지 않는다", async () => {
    const store = createOrderedStore();
    const { finish } = await leaveDuringConfirmation(store, "/payment");
    store.getState().setOrder(otherSelection);

    await finish(paid);

    expect(store.getState().order).toEqual(otherSelection);
    expect(store.getState().paymentStatus).toBe("IDLE");
    expect(router.replace).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it("확인 중 같은 주문의 결제 화면으로 가면 완료 화면으로 이동한다", async () => {
    const store = createOrderedStore();
    const { finish } = await leaveDuringConfirmation(
      store,
      "/payment?productId=product-1",
    );

    await finish(paid);

    expect(router.replace).toHaveBeenCalledExactlyOnceWith(
      "/payment/success?orderId=ORDER-1",
    );
    expect(store.getState().order).toBeNull();
  });
});
