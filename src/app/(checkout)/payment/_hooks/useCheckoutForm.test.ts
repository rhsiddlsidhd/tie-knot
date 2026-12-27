import { assert, describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { CheckoutItem } from "@/domain/checkout";
import { MOBILE_INVITATION_CATEGORY } from "@/domain/product-category";
import { useCheckoutForm } from "./useCheckoutForm";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import { toast } from "sonner";

const buildOrder = (overrides?: Partial<CheckoutItem>): CheckoutItem => ({
  productId: "product-1",
  productType: "digital",
  category: MOBILE_INVITATION_CATEGORY,
  title: "봄맞이 청첩장",
  thumbnail: "https://example.com/thumb.jpg",
  originalPrice: 10000,
  discountedPrice: 9000,
  discountAmount: 1000,
  optionsTotalPrice: 0,
  finalPrice: 9000,
  quantity: 1,
  selectedFeatures: [],
  ...overrides,
});

const buildSubmitEvent = (extraFields?: Record<string, string>) => {
  const form = document.createElement("form");
  const fields = {
    buyerName: "홍길동",
    buyerEmail: "test@example.com",
    buyerPhone: "010-1234-5678",
    payMethod: "CARD",
    ...extraFields,
  };
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement("input");
    input.name = name;
    input.value = value;
    form.appendChild(input);
  });

  return {
    preventDefault: vi.fn(),
    currentTarget: form,
  } as unknown as React.FormEvent;
};

describe("useCheckoutForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("order가 없으면 에러 토스트와 함께 홈으로 이동한다", () => {
    const routerReplace = vi.fn();
    const action = vi.fn<(formData: FormData) => void>();
    const { result } = renderHook(() =>
      useCheckoutForm({
        order: null,
        action,
        router: { replace: routerReplace } as never,
      }),
    );

    act(() => {
      result.current.handleSubmit(buildSubmitEvent());
    });

    expect(toast.error).toHaveBeenCalledWith(
      "주문 정보를 찾을 수 없습니다. 다시 시도해주세요.",
    );
    expect(routerReplace).toHaveBeenCalledWith("/");
    expect(action).not.toHaveBeenCalled();
  });

  it("입력값 검증에 실패하면 errors에 담고 action을 호출하지 않는다", () => {
    const routerReplace = vi.fn();
    const action = vi.fn<(formData: FormData) => void>();
    const { result } = renderHook(() =>
      useCheckoutForm({
        order: buildOrder(),
        action,
        router: { replace: routerReplace } as never,
      }),
    );

    const event = buildSubmitEvent();
    const email = event.currentTarget.querySelector<HTMLInputElement>(
      'input[name="buyerEmail"]',
    );
    assert.exists(email);
    email.value = "invalid-email";

    act(() => {
      result.current.handleSubmit(event);
    });

    expect(action).not.toHaveBeenCalled();
    expect(result.current.errors.buyerEmail).toBeDefined();
  });

  it("정상 입력이면 주문 정보를 formData에 담아 action을 호출한다", () => {
    const routerReplace = vi.fn();
    const action = vi.fn<(formData: FormData) => void>();
    const order = buildOrder();
    const { result } = renderHook(() =>
      useCheckoutForm({
        order,
        action,
        router: { replace: routerReplace } as never,
      }),
    );

    act(() => {
      result.current.handleSubmit(buildSubmitEvent());
    });

    expect(action).toHaveBeenCalledTimes(1);
    const [call] = action.mock.calls;
    assert.isDefined(call);
    const [formData] = call;
    expect(formData.get("productId")).toBe("product-1");
    expect(formData.get("productCategory")).toBe(MOBILE_INVITATION_CATEGORY);
    expect(result.current.errors).toEqual({});
  });

  it("실물 상품인데 배송 정보가 비어있으면 shippingErrors에 담고 action을 호출하지 않는다", () => {
    const routerReplace = vi.fn();
    const action = vi.fn<(formData: FormData) => void>();
    const order = buildOrder({
      productType: "physical",
      category: "favor",
    });
    const { result } = renderHook(() =>
      useCheckoutForm({
        order,
        action,
        router: { replace: routerReplace } as never,
      }),
    );

    expect(result.current.requiresShipping).toBe(true);

    act(() => {
      result.current.handleSubmit(buildSubmitEvent());
    });

    expect(action).not.toHaveBeenCalled();
    expect(result.current.shippingErrors.receiver).toBeDefined();
  });

  it("실물 상품 + 배송 정보를 채우면 formData에 담아 action을 호출한다", () => {
    const routerReplace = vi.fn();
    const action = vi.fn<(formData: FormData) => void>();
    const order = buildOrder({
      productType: "physical",
      category: "favor",
    });
    const { result } = renderHook(() =>
      useCheckoutForm({
        order,
        action,
        router: { replace: routerReplace } as never,
      }),
    );

    act(() => {
      result.current.handleSubmit(
        buildSubmitEvent({
          shippingReceiver: "홍길동",
          shippingPhone: "010-1234-5678",
          ship_address: "서울시 강남구",
          ship_address_detail: "101동 202호",
        }),
      );
    });

    expect(action).toHaveBeenCalledTimes(1);
    const [call] = action.mock.calls;
    assert.isDefined(call);
    const [formData] = call;
    expect(formData.get("productType")).toBe("physical");
    expect(formData.get("productCategory")).toBe("favor");
    expect(result.current.shippingErrors).toEqual({});
  });
});
