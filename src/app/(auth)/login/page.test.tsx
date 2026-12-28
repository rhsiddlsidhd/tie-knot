import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("./_components/LoginFormSection", () => ({
  LoginFormSection: ({ returnPath }: { returnPath: string }) => (
    <p>{returnPath}</p>
  ),
}));

import LoginPage from "./page";

it.each<{
  label: string;
  searchParams: { productId?: string | string[] };
  returnPath: string;
}>([
  {
    label: "상품 ID가 있으면 그 상품의 결제 화면",
    searchParams: { productId: "product-1" },
    returnPath: "/payment?productId=product-1",
  },
  { label: "상품 ID가 없으면 홈", searchParams: {}, returnPath: "/" },
  {
    label: "상품 ID가 여러 번 있으면 홈",
    searchParams: { productId: ["product-1", "product-2"] },
    returnPath: "/",
  },
  {
    label: "외부 주소가 들어와도 결제 화면",
    searchParams: { productId: "//evil.example?a=1" },
    returnPath: "/payment?productId=%2F%2Fevil.example%3Fa%3D1",
  },
])(
  "로그인한 뒤 돌아갈 곳은 $label이다",
  async ({ searchParams, returnPath }) => {
    render(await LoginPage({ searchParams: Promise.resolve(searchParams) }));

    expect(screen.getByText(returnPath)).toBeInTheDocument();
  },
);
