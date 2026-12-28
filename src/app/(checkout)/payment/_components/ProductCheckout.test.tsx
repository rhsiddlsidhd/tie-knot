import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/domain/product";

const { router } = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/server/actions/create-order-action", () => ({
  createOrderAction: vi.fn(),
}));
vi.mock("@/server/actions/complete-payment-action", () => ({
  completePaymentAction: vi.fn(),
}));
vi.mock("@/client/integrations/portone/request-payment", () => ({
  requestPayment: vi.fn(),
}));
vi.mock("@/client/integrations/daum/useDaumPopup", () => ({
  useDaumPopup: () => ({ address: "", handleDaumAddressPopup: vi.fn() }),
}));

import { toast } from "sonner";
import { createAppStore } from "@/client/stores/create-app-store";
import { StoreProvider } from "@/client/stores/StoreProvider";
import { ProductCheckout } from "./ProductCheckout";

const candle: Product = {
  id: "product-1",
  title: "답례품 캔들",
  description: "손님께 드리는 감사 선물입니다.",
  thumbnail: "https://res.cloudinary.com/demo/image/upload/candle.jpg",
  price: 10000,
  productType: "physical",
  category: "favor",
  subCategory: "candle",
  isPremium: false,
  featureIds: [],
  isFeatured: false,
  priority: 0,
  likesCount: 0,
  views: 0,
  salesCount: 0,
  discount: { discountType: "amount", value: 0 },
  status: "active",
  images: [],
  minQuantity: 1,
  maxQuantity: 5,
  ratingAverage: 0,
  ratingCount: 0,
  isLiked: false,
  discountedPrice: 10000,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  deletedAt: null,
};

const renderCheckout = (store: ReturnType<typeof createAppStore>) =>
  render(
    <StoreProvider store={store}>
      <ProductCheckout product={candle} options={[]} />
    </StoreProvider>,
  );

const expectReturnToProduct = () => {
  expect(toast.error).toHaveBeenCalledWith("수량과 옵션을 다시 선택해주세요.");
  expect(router.replace).toHaveBeenCalledWith("/products/favor/product-1");
  expect(screen.queryByText("구매자 정보")).not.toBeInTheDocument();
  expect(screen.queryByText("총 결제금액")).not.toBeInTheDocument();
};

describe("ProductCheckout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => sessionStorage.clear());

  it("저장된 값의 종류와 가격을 바꿔도 배송지 폼과 금액은 조회한 상품을 따른다", () => {
    sessionStorage.setItem(
      "order-storage",
      JSON.stringify({
        version: 5,
        state: {
          order: {
            productId: "product-1",
            quantity: 2,
            featureIds: [],
            productType: "digital",
            title: "바꾼 이름",
            discountedPrice: 1,
            finalPrice: 1,
          },
        },
      }),
    );

    renderCheckout(createAppStore());

    expect(screen.getByText("배송 정보")).toBeInTheDocument();
    expect(screen.getByText("답례품 캔들")).toBeInTheDocument();
    expect(screen.getByText("2개")).toBeInTheDocument();
    expect(screen.getByText("20,000원")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("저장된 선택이 없으면 다시 선택하라고 알리고 상품 상세로 보낸다", () => {
    renderCheckout(createAppStore());

    expectReturnToProduct();
  });

  it("다른 상품을 고른 뒤 이 상품의 주소로 돌아오면 상품 상세로 보낸다", () => {
    const store = createAppStore();
    store
      .getState()
      .setOrder({ productId: "product-2", quantity: 1, featureIds: [] });

    renderCheckout(store);

    expectReturnToProduct();
  });

  it.each([
    { label: "최대 수량을 넘으면", quantity: 6, featureIds: [] },
    { label: "없어진 옵션이 있으면", quantity: 1, featureIds: ["deleted"] },
  ])(
    "저장된 선택에 $label 고쳐 쓰지 않고 상품 상세로 보낸다",
    ({ quantity, featureIds }) => {
      const store = createAppStore();
      store
        .getState()
        .setOrder({ productId: "product-1", quantity, featureIds });

      renderCheckout(store);

      expectReturnToProduct();
    },
  );

  it("저장된 값을 읽기 전에는 폼을 보여주거나 이동하지 않고, 읽은 뒤 폼을 보여준다", () => {
    const store = createAppStore();
    store
      .getState()
      .setOrder({ productId: "product-1", quantity: 1, featureIds: [] });
    store.getState().setHasHydrated(false);

    renderCheckout(store);

    expect(screen.queryByText("구매자 정보")).not.toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();

    act(() => store.getState().setHasHydrated(true));

    expect(screen.getByText("구매자 정보")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("결제에 성공해 저장된 선택이 비워져도 화면을 유지하고 이동하지 않는다", () => {
    const store = createAppStore();
    store
      .getState()
      .setOrder({ productId: "product-1", quantity: 1, featureIds: [] });
    renderCheckout(store);

    act(() => store.getState().clearOrder());

    expect(screen.getByText("구매자 정보")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("결제를 마친 뒤 뒤로 돌아오면 상품 상세로 보낸다", () => {
    const store = createAppStore();
    store.getState().setPaymentStatus("PAID");

    renderCheckout(store);

    expectReturnToProduct();
  });
});
