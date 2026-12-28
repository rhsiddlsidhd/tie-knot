"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useOrderStore } from "@/client/stores/useOrderStore";
import { resolveCheckoutItem, type CheckoutItem } from "@/domain/checkout";
import type { PremiumFeature } from "@/domain/premium-feature";
import type { Product } from "@/domain/product";
import { ROUTES } from "@/domain/route";
import { Spinner } from "@/ui/components/ui/spinner";
import { CheckoutFormSection } from "./CheckoutFormSection";
import { CheckoutGrid } from "./CheckoutGrid";
import { OrderSummary } from "./OrderSummary";

interface ProductCheckoutProps {
  product: Product;
  options: PremiumFeature[];
}

// 상품 정보와 가격은 서버가 조회한 값을 쓰고, 브라우저에 저장된 값에서는 수량과 옵션
// ID만 읽는다.
const ProductCheckout = ({ product, options }: ProductCheckoutProps) => {
  const router = useRouter();
  const hasHydrated = useOrderStore((state) => state._hasHydrated);
  const selection = useOrderStore((state) => state.order);

  // 결제에 성공하면 다른 화면으로 옮기기 전에 저장된 선택이 먼저 비워진다. 화면을 열 때
  // 정한 주문을 계속 써서, 그때 선택이 없다고 판단해 이동하지 않게 한다. 전역 결제
  // 상태로 막으면 결제한 뒤 이 화면으로 돌아왔을 때도 이동하지 못한다.
  const [initialOrder, setInitialOrder] = useState<CheckoutItem | null>(null);
  const order =
    initialOrder ??
    (hasHydrated ? resolveCheckoutItem(product, options, selection) : null);
  if (order !== initialOrder) setInitialOrder(order);

  const isSelectionInvalid = hasHydrated && !order;
  const productPath = ROUTES.products.detail(product.category, product.id);

  useEffect(() => {
    if (!isSelectionInvalid) return;
    toast.error("수량과 옵션을 다시 선택해주세요.");
    router.replace(productPath);
  }, [isSelectionInvalid, productPath, router]);

  if (!order) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <CheckoutGrid summary={<OrderSummary order={order} />}>
      <CheckoutFormSection order={order} />
    </CheckoutGrid>
  );
};

export { ProductCheckout };
