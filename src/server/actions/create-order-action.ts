"use server";

import "server-only";
import { AppError } from "@/domain/error";
import type { ApiResponse } from "@/domain/error";
import { redirect } from "next/navigation";

import { getAuth } from "@/server/data/auth";
import { createOrder } from "@/server/data/order";
import { actionError } from "@/server/http/response";

import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { createOrderSchema } from "@/domain/schemas/order";
import type { PayMethod } from "@/domain/payment";
import type { CreateOrderResult } from "@/domain/checkout";
import type { ProductCategory } from "@/domain/product-category";
import { ROUTES } from "@/domain/route";

const createOrderAction = async (
  _prev: unknown,
  formData: FormData,
): Promise<ApiResponse<CreateOrderResult>> => {
  // 로그인 안 된 상태면 로그인 페이지로(리다이렉트는 try/catch 밖에서)
  if (!(await getAuth())) {
    const productId = formData.get("productId");
    redirect(
      typeof productId === "string"
        ? ROUTES.loginForCheckout(productId)
        : ROUTES.login,
    );
  }

  // 옵션을 팔던 때에 연 결제 화면은 옵션을 담아 보낸다. 옵션을 빼고 주문하면 화면에서 본
  // 금액과 달라지므로 거부한다.
  const selectedFeatures = formData.get("selectedFeatures");
  if (selectedFeatures !== null && selectedFeatures !== "[]") {
    return actionError(
      new AppError(
        "VALIDATION",
        "선택할 수 없는 옵션입니다. 상품 페이지에서 다시 주문해주세요.",
      ),
    );
  }

  // 디지털 상품 주문은 ShippingInfoCard 자체가 폼에 없어 이 필드들이 애초에 안
  // 실려있다 — 칸이 있었는지만 보고, 있는데 값이 비었으면 아래 zod
  // 검증(shipping.optional())을 통과 못 시켜 걸러지게 둔다. 배송 정보가 필요한 상품인지는
  // 브라우저 값이 아니라 createOrder가 DB의 상품 종류로 판단한다.
  const data = {
    buyerName: formData.get("buyerName") as string,
    buyerEmail: formData.get("buyerEmail") as string,
    buyerPhone: formData.get("buyerPhone") as string,
    payMethod: formData.get("payMethod") as PayMethod,
    product: {
      productId: formData.get("productId") as string,
      title: formData.get("productTitle") as string,
      thumbnail: formData.get("productThumbnail") as string,
      category: formData.get("productCategory") as ProductCategory,
      pricing: {
        originalPrice: Number(formData.get("originalPrice")),
        discountedPrice: Number(formData.get("discountedPrice")),
      },
      quantity: Number(formData.get("productQuantity")),
    },
    shipping: formData.has("shippingReceiver")
      ? {
          receiver: formData.get("shippingReceiver") as string,
          phone: formData.get("shippingPhone") as string,
          address: formData.get("ship_address") as string,
          addressDetail: formData.get("ship_address_detail") as string,
        }
      : undefined,
  };

  // Zod 스키마로 유효성 검증
  const parsed = validateAndFlatten(createOrderSchema, data);

  if (!parsed.success) {
    return actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요.", {
        errors: parsed.error,
      }),
    );
  }

  try {
    const order = await createOrder(parsed.data);

    return {
      success: true,
      data: {
        ...order,
        message: "주문이 성공적으로 생성되었습니다. 결제를 진행해주세요.",
      },
    };
  } catch (e) {
    return actionError(e);
  }
};

export { createOrderAction };
