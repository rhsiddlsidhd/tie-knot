"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";

import { useOrderStore } from "@/client/stores/useOrderStore";
import type { Product } from "@/domain/product";
import type { PremiumFeature } from "@/domain/premium-feature";

import type { CheckoutSelection } from "@/domain/checkout";
import { ProductSummary } from "./ProductSummary";
import { ROUTES } from "@/domain/route";
const ProductSummarySection = ({
  product,
  options,
}: {
  product: Product;
  options: PremiumFeature[];
}) => {
  const router = useRouter();
  const setOrder = useOrderStore((state) => state.setOrder);

  const handlePurchase = useCallback(
    (selection: CheckoutSelection) => {
      setOrder(selection);
      router.push(ROUTES.payment.checkout(selection.productId));
    },
    [setOrder, router],
  );

  return (
    <ProductSummary
      product={product}
      options={options}
      onPurchase={handlePurchase}
    />
  );
};

export { ProductSummarySection };
