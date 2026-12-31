import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Product } from "@/domain/product";
import { ProductOptions } from "./ProductOptions";
import { INVITATION_CATEGORY } from "@/domain/product-category";

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({
    id: "product-1",
    title: "봄맞이 청첩장",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    thumbnail: "https://example.com/thumb.jpg",
    price: 10000,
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
    images: [],
    minQuantity: 1,
    maxQuantity: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  }) as Product;

describe("ProductOptions (상품 상세) — 수량 모드 파생(REQ-4)", () => {
  it("minQuantity===1 && maxQuantity===1이면 '1개' 고정 표시고 stepper가 없다(invitation 회귀 없음)", () => {
    render(
      <ProductOptions
        product={buildProduct({ minQuantity: 1, maxQuantity: 1 })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByText("1개")).toBeInTheDocument();
    expect(screen.queryByLabelText("수량")).not.toBeInTheDocument();
  });

  it("maxQuantity===0이면 상한 없는 stepper(소프트 상한 99)로 렌더한다", () => {
    render(
      <ProductOptions
        product={buildProduct({ minQuantity: 1, maxQuantity: 0 })}
        onPurchase={vi.fn()}
      />,
    );

    const input = screen.getByLabelText<HTMLInputElement>("수량");
    expect(input).not.toBeDisabled();
    expect(input.max).toBe("");
  });

  it("그 외(min/max 둘 다 유효)에는 [min, max] stepper로 렌더한다", () => {
    render(
      <ProductOptions
        product={buildProduct({ minQuantity: 2, maxQuantity: 5 })}
        onPurchase={vi.fn()}
      />,
    );

    const input = screen.getByLabelText<HTMLInputElement>("수량");
    expect(input).toHaveValue(2);
    expect(input.min).toBe("2");
    expect(input.max).toBe("5");
  });
});

describe("ProductOptions — 총 상품 금액/구매 (수량 반영, 회귀 방지)", () => {
  it("초기 수량이 product.minQuantity다(1이 아님)", () => {
    render(
      <ProductOptions
        product={buildProduct({ minQuantity: 3, maxQuantity: 10 })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("수량")).toHaveValue(3);
  });

  it("총 상품 금액은 할인가에 수량을 곱한 값이다", async () => {
    const user = userEvent.setup();
    render(
      <ProductOptions
        product={buildProduct({
          price: 10000,
          discount: { discountType: "amount", value: 1000 },
          discountedPrice: 9000,
          minQuantity: 1,
          maxQuantity: 5,
        })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByText("9,000원")).toBeInTheDocument();

    await user.click(screen.getByLabelText("수량 증가"));

    expect(screen.getByText("18,000원")).toBeInTheDocument();
  });

  it("구매하기 클릭 시 변경한 수량과 상품 ID만 전달한다(stale quantity 회귀 방지)", async () => {
    const user = userEvent.setup();
    const onPurchase = vi.fn();
    render(
      <ProductOptions
        product={buildProduct({
          price: 10000,
          discountedPrice: 10000,
          minQuantity: 1,
          maxQuantity: 5,
        })}
        onPurchase={onPurchase}
      />,
    );

    await user.click(screen.getByLabelText("수량 증가"));
    await user.click(screen.getByLabelText("수량 증가"));
    await user.click(screen.getByRole("button", { name: /구매하기/ }));

    expect(onPurchase).toHaveBeenCalledWith({
      productId: "product-1",
      quantity: 3,
    });
  });
});

describe("ProductOptions — 판매 상태", () => {
  it.each([
    { status: "soldOut", label: "품절된 상품" },
    { status: "inactive", label: "판매 중지" },
  ] as const)(
    "$status 상품이면 구매 버튼 대신 비활성화된 $label 버튼을 보여준다",
    ({ status, label }) => {
      render(
        <ProductOptions
          product={buildProduct({ status })}
          onPurchase={vi.fn()}
        />,
      );

      expect(screen.getByRole("button", { name: label })).toBeDisabled();
      expect(
        screen.queryByRole("button", { name: "구매하기" }),
      ).not.toBeInTheDocument();
    },
  );

  it("판매중 상품이면 구매 버튼을 누를 수 있다", () => {
    render(
      <ProductOptions
        product={buildProduct({ status: "active" })}
        onPurchase={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "구매하기" })).toBeEnabled();
  });
});
