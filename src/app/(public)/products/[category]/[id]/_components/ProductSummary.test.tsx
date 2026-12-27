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
import { MOBILE_INVITATION_CATEGORY } from "@/domain/product-category";

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({
    id: "product-1",
    title: "봄맞이 청첩장",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    thumbnail: "https://example.com/thumb.jpg",
    price: 10000,
    productType: "digital",
    category: MOBILE_INVITATION_CATEGORY,
    subCategory: "wedding",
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
    render(
      <ProductSummary
        product={buildProduct()}
        options={[]}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
    expect(
      screen.getByText("봄 시즌 한정 모바일 청첩장 템플릿입니다."),
    ).toBeInTheDocument();
  });
});
