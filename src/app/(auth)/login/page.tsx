import { LoginFormSection } from "./_components/LoginFormSection";
import { ROUTES } from "@/domain/route";
import React from "react";

const LoginPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ productId?: string | string[] }>;
}) => {
  const { productId } = await searchParams;

  // 주소로 받은 경로를 그대로 쓰지 않고 결제 화면 경로를 직접 만들어, 외부 주소로
  // 보내는 링크로 악용되지 않게 한다.
  return (
    <LoginFormSection
      returnPath={
        typeof productId === "string"
          ? ROUTES.payment.checkout(productId)
          : ROUTES.home
      }
    />
  );
};

export default LoginPage;
