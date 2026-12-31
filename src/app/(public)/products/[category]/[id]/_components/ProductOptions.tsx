"use client";
import React, { useCallback, useMemo, useState } from "react";
import { ShoppingCart } from "lucide-react";

import { Button } from "@/ui/components/ui/button";

import { QuantityStepper } from "./QuantityStepper";
import type { Product } from "@/domain/product";

import type { CheckoutSelection } from "@/domain/checkout";
import { calculatePrice, formatPriceWithComma } from "@/domain/price";

// 무제한(maxQuantity===0) 모드의 stepper 상한 — DB/서버 제약이 아니라 순수 UI 편의 상한이다.
// 서버(createOrder)는 maxQuantity===0이면 상한 검증 자체를 스킵한다(진짜 무제한).
// 경계면 검증에서 "UI 99 vs 서버 무제한 = 불일치"로 오판하지 말 것(01_ui_flow.md §7-1).
const UNLIMITED_SOFT_MAX = 99;

type QuantityMode = "fixed" | "open" | "range";

// 분기 입력은 오직 minQuantity/maxQuantity 두 숫자뿐이다 — product.category를 읽지 않는다.
const deriveQuantityMode = (
  minQuantity: number,
  maxQuantity: number,
): QuantityMode => {
  if (minQuantity === 1 && maxQuantity === 1) return "fixed";
  if (maxQuantity === 0) return "open";
  return "range";
};

const ProductOptions = ({
  product,
  onPurchase,
}: {
  product: Product;
  onPurchase: (selection: CheckoutSelection) => void;
}) => {
  const mode = useMemo(
    () => deriveQuantityMode(product.minQuantity, product.maxQuantity),
    [product.minQuantity, product.maxQuantity],
  );

  // 1로 초기화하지 않는다 — min이 2 이상인 상품에서 즉시 범위 밖이 된다.
  const [quantity, setQuantity] = useState(product.minQuantity);

  const upperBound = mode === "open" ? UNLIMITED_SOFT_MAX : product.maxQuantity;

  const discountedPrice = useMemo(() => {
    return calculatePrice(product.price, product.discount);
  }, [product.price, product.discount]);

  // 화면의 "총 상품 금액"이 /payment의 finalPrice(discountedPrice * quantity)와 어긋나면 안 된다.
  const totalPrice = discountedPrice * quantity;

  const handlePurchase = useCallback(() => {
    onPurchase({
      productId: product.id,
      quantity,
    });
  }, [product.id, onPurchase, quantity]);

  return (
    <div>
      {/* Quantity */}
      <div className="flex items-center justify-between py-4">
        <span className="text-md font-medium">수량</span>
        {mode === "fixed" ? (
          <span
            aria-disabled="true"
            className="text-muted-foreground rounded-md border px-3 py-1.5 text-sm opacity-60"
          >
            1개
          </span>
        ) : (
          <QuantityStepper
            id="quantity"
            value={quantity}
            min={product.minQuantity}
            max={upperBound}
            onChange={setQuantity}
            unlimited={mode === "open"}
          />
        )}
      </div>

      {/* Total Price */}
      <div className="flex items-center justify-between py-4">
        <span className="text-md font-medium">총 상품 금액</span>
        <span className="text-destructive text-xl font-bold">
          {formatPriceWithComma(totalPrice)}원
        </span>
      </div>
      <div className="flex gap-2">
        {/* 장바구니 기능 자체가 아직 없다 — 준비중 안내만(feat/brand-design-tokens plan 참고) */}
        <Button
          size="lg"
          variant="outline"
          className="flex-1"
          onClick={() => alert("장바구니 기능은 준비 중입니다")}
        >
          <ShoppingCart className="mr-2 h-5 w-5" />
          장바구니에 담기
        </Button>
        <Button
          size="lg"
          className="flex-1"
          onClick={handlePurchase}
          disabled={product.status !== "active"}
        >
          {product.status === "active"
            ? "구매하기"
            : product.status === "soldOut"
              ? "품절된 상품"
              : "판매 중지"}
        </Button>
      </div>
    </div>
  );
};

export { ProductOptions };
