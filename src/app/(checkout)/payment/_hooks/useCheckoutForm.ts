"use client";

import { useState, startTransition } from "react";
import type React from "react";
import { isShippingRequired } from "@/domain/product-type";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import type { BuyerInfo, ShippingInfo } from "@/domain/schemas/order";
import { buyerInfoSchema, shippingInfoSchema } from "@/domain/schemas/order";
import type { CheckoutItem } from "@/domain/checkout";

interface UseCheckoutFormOptions {
  order: CheckoutItem;
  action: (formData: FormData) => void;
}

const useCheckoutForm = ({ order, action }: UseCheckoutFormOptions) => {
  const [errors, setErrors] = useState<
    Partial<Record<keyof BuyerInfo, string[]>>
  >({});
  const [shippingErrors, setShippingErrors] = useState<
    Partial<Record<keyof ShippingInfo, string[]>>
  >({});

  const requiresShipping = isShippingRequired(order.productType);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setShippingErrors({});

    const formData = new FormData(e.currentTarget as HTMLFormElement);

    const parsed = validateAndFlatten<BuyerInfo>(buyerInfoSchema, {
      buyerName: formData.get("buyerName") as string,
      buyerEmail: formData.get("buyerEmail") as string,
      buyerPhone: formData.get("buyerPhone") as string,
      payMethod: formData.get("payMethod") as string,
    });

    if (!parsed.success) {
      setErrors(parsed.error);
      return;
    }

    if (requiresShipping) {
      const shippingParsed = validateAndFlatten<ShippingInfo>(
        shippingInfoSchema,
        {
          receiver: formData.get("shippingReceiver") as string,
          phone: formData.get("shippingPhone") as string,
          address: formData.get("ship_address") as string,
          addressDetail: formData.get("ship_address_detail") as string,
        },
      );

      if (!shippingParsed.success) {
        setShippingErrors(shippingParsed.error);
        return;
      }
    }

    const {
      productId,
      category,
      originalPrice,
      discountedPrice,
      quantity,
      selectedFeatures,
      thumbnail,
      title,
    } = order;
    formData.append("productId", productId);
    formData.append("productCategory", category);
    formData.append("productTitle", title);
    formData.append("productThumbnail", thumbnail);
    formData.append("productQuantity", String(quantity));
    formData.append("originalPrice", String(originalPrice));
    formData.append("discountedPrice", String(discountedPrice));
    formData.append("selectedFeatures", JSON.stringify(selectedFeatures));
    startTransition(() => action(formData));
  };

  return { errors, shippingErrors, requiresShipping, handleSubmit };
};

export { useCheckoutForm };
