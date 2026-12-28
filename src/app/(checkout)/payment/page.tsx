export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { ProductCheckout } from "./_components/ProductCheckout";
import { RetryCheckout } from "./_components/RetryCheckout";
import { UnavailableProductNotice } from "./_components/UnavailableProductNotice";
import { ROUTES } from "@/domain/route";
import { getAuth } from "@/server/data/auth";
import { listPremiumFeaturesByIds } from "@/server/data/premium-feature";
import { findProduct } from "@/server/data/product";
import React from "react";

const page = async ({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string | string[] }>;
}) => {
  const { productId } = await searchParams;

  // verifySession은 로그인 화면에 상품 ID를 넘기지 못하므로 여기서 직접 보낸다.
  if (!(await getAuth())) {
    redirect(
      typeof productId === "string"
        ? ROUTES.loginForCheckout(productId)
        : ROUTES.login,
    );
  }

  // 내 주문의 결제하기는 상품 ID 없이 들어온다.
  if (productId === undefined) return <RetryCheckout />;

  // 주소에 상품 ID가 여러 번 있으면 배열로 들어온다.
  const product =
    typeof productId === "string" ? await findProduct(productId) : null;
  // createOrder와 같은 기준이다. 판매 중이 아니면 주문을 저장할 수 없다.
  if (product?.status !== "active") return <UnavailableProductNotice />;

  const options = await listPremiumFeaturesByIds(product.featureIds);

  return (
    <ProductCheckout key={product.id} product={product} options={options} />
  );
};

export default page;
