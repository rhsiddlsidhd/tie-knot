import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Product } from "@/domain/product";

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));

vi.mock("@/server/actions/toggle-product-like-action", () => ({
  toggleProductLikeAction: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

vi.mock("@/client/hooks/useAuth", () => ({
  useAuth: useAuthMock,
}));

import { ProductSummary } from "./ProductSummary";
import { INVITATION_CATEGORY } from "@/domain/product-category";

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({
    id: "product-1",
    title: "봄맞이 청첩장",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    thumbnail: "https://example.com/thumb.jpg",
    price: 10000,
    productType: "digital",
    category: INVITATION_CATEGORY,
    subCategory: "mobile-wedding-invitation",
    isPremium: false,
    isFeatured: false,
    priority: 0,
    discount: { discountType: "rate", value: 0 },
    status: "active",
    likesCount: 0,
    featureIds: [],
    isLiked: false,
    discountedPrice: 10000,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  }) as Product;

describe("ProductSummary (상품 상세)", () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({ session: null, isLoading: false });
  });

  it("상품 제목/설명/카테고리 라벨을 렌더링한다", () => {
    render(<ProductSummary product={buildProduct()} onPurchase={vi.fn()} />);

    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
    expect(
      screen.getByText("봄 시즌 한정 모바일 청첩장 템플릿입니다."),
    ).toBeInTheDocument();
  });

  it("추천 상품이면 추천 배지만 보여주고 프리미엄 배지는 보여주지 않는다", () => {
    render(
      <ProductSummary
        product={buildProduct({ isFeatured: true, isPremium: true })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByText("추천")).toBeInTheDocument();
    expect(screen.queryByText("프리미엄")).not.toBeInTheDocument();
  });

  it("모바일 청첩장이면 상품 테마의 미리보기로 연결한다", () => {
    const { container } = render(
      <ProductSummary
        product={buildProduct({ theme: "blossom" })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByText("미리보기")).toBeInTheDocument();
    expect(
      container.querySelector('a[href="/preview/sample/blossom"]'),
    ).toBeInTheDocument();
  });

  it("모바일 청첩장이 아닌 디지털 상품이면 미리보기를 보여주지 않는다", () => {
    const { container } = render(
      <ProductSummary
        product={buildProduct({
          category: "ceremony",
          subCategory: "program-book",
        })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.queryByText("미리보기")).not.toBeInTheDocument();
    expect(
      container.querySelector('a[href^="/preview/sample"]'),
    ).not.toBeInTheDocument();
  });

  it("디지털 상품이면 발행·열람 기한·환불 불가를 안내한다", () => {
    render(<ProductSummary product={buildProduct()} onPurchase={vi.fn()} />);

    expect(
      screen.getByText(
        "결제 후 내 주문에서 초대장 정보를 입력하고 발행할 수 있습니다.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("발행한 초대장은 예식일 10일 뒤까지 볼 수 있습니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("디지털 상품 특성상 구매 후 환불이 불가합니다."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/평생|무제한으로|배송지/),
    ).not.toBeInTheDocument();
  });

  it("모바일 청첩장이 아닌 디지털 상품이면 초대장 안내 없이 디지털 안내를 한다", () => {
    render(
      <ProductSummary
        product={buildProduct({
          title: "예식 순서지 파일",
          description: "내려받아 쓰는 순서지입니다.",
          category: "ceremony",
          subCategory: "program-book",
        })}
        onPurchase={vi.fn()}
      />,
    );

    expect(
      screen.getByText("배송 없이 온라인으로 제공됩니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("디지털 상품 특성상 구매 후 환불이 불가합니다."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/초대장|배송지/)).not.toBeInTheDocument();
  });

  it("실물 상품이면 배송 안내만 하고 디지털 안내는 보여주지 않는다", () => {
    render(
      <ProductSummary
        product={buildProduct({
          productType: "physical",
          title: "답례품 캔들",
          description: "손님께 드리는 감사 선물입니다.",
          category: "favor",
          subCategory: "candle",
        })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByText("입력한 배송지로 배송됩니다.")).toBeInTheDocument();
    expect(
      screen.queryByText(/디지털|환불|초대장|호스팅|무제한으로/),
    ).not.toBeInTheDocument();
  });
});
