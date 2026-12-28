import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import type { CheckoutSelection } from "@/domain/checkout";

const { pushMock, setOrderMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  setOrderMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/client/stores/useOrderStore", () => ({
  useOrderStore: (
    selector: (s: { setOrder: (item: unknown) => void }) => unknown,
  ) => selector({ setOrder: setOrderMock }),
}));

vi.mock("./ProductSummary", () => ({
  ProductSummary: (props: {
    product: unknown;
    options: unknown;
    onPurchase: (selection: CheckoutSelection) => void;
  }): null => {
    receivedPropsRef.current = props;
    return null;
  },
}));

const receivedPropsRef: {
  current: {
    product: unknown;
    options: unknown;
    onPurchase: ((selection: CheckoutSelection) => void) | null;
  } | null;
} = { current: null };

import { ProductSummarySection } from "./ProductSummarySection";

const selection: CheckoutSelection = {
  productId: "product-1",
  quantity: 2,
  featureIds: ["feature-1"],
};

describe("ProductSummarySection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    receivedPropsRef.current = null;
  });

  it("product/options를 순수 컴포넌트에 그대로 전달한다", () => {
    const product = { id: "product-1", title: "봄맞이 청첩장" } as never;
    const options = [{ id: "feature-1" }] as never;

    render(<ProductSummarySection product={product} options={options} />);

    expect(receivedPropsRef.current?.product).toBe(product);
    expect(receivedPropsRef.current?.options).toBe(options);
  });

  it("구매 시 고른 값을 store에 저장하고 상품 ID가 담긴 결제 주소로 이동한다", () => {
    render(
      <ProductSummarySection
        product={{ id: "product-1" } as never}
        options={[]}
      />,
    );

    receivedPropsRef.current?.onPurchase?.(selection);

    expect(setOrderMock).toHaveBeenCalledWith({
      productId: "product-1",
      quantity: 2,
      featureIds: ["feature-1"],
    });
    expect(setOrderMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith("/payment?productId=product-1");
    expect(pushMock).toHaveBeenCalledTimes(1);
  });

  it("store 저장과 라우팅 순서는 setOrder가 먼저다", () => {
    const callOrder: string[] = [];
    setOrderMock.mockImplementation(() => callOrder.push("setOrder"));
    pushMock.mockImplementation(() => callOrder.push("push"));

    render(
      <ProductSummarySection
        product={{ id: "product-1" } as never}
        options={[]}
      />,
    );
    receivedPropsRef.current?.onPurchase?.(selection);

    expect(callOrder).toEqual(["setOrder", "push"]);
  });
});
