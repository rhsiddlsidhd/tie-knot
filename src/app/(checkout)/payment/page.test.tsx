import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PremiumFeature } from "@/domain/premium-feature";
import type { Product, ProductStatus } from "@/domain/product";

const { getAuthMock, findProductMock, listPremiumFeaturesByIdsMock } =
  vi.hoisted(() => ({
    getAuthMock: vi.fn(),
    findProductMock: vi.fn(),
    listPremiumFeaturesByIdsMock: vi.fn(),
  }));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));
vi.mock("@/server/data/auth", () => ({ getAuth: getAuthMock }));
vi.mock("@/server/data/product", () => ({ findProduct: findProductMock }));
vi.mock("@/server/data/premium-feature", () => ({
  listPremiumFeaturesByIds: listPremiumFeaturesByIdsMock,
}));
vi.mock("./_components/ProductCheckout", () => ({
  ProductCheckout: ({
    product,
    options,
  }: {
    product: Product;
    options: PremiumFeature[];
  }) => (
    <p>
      주문 폼 {product.title} {options.map(({ label }) => label).join()}
    </p>
  ),
}));
vi.mock("./_components/RetryCheckout", () => ({
  RetryCheckout: () => <p>재결제</p>,
}));

import PaymentPage from "./page";

const productId = "64b000000000000000000001";

const buildProduct = (status: ProductStatus) =>
  ({
    id: productId,
    title: "답례품 캔들",
    status,
    featureIds: ["feature-1"],
  }) as Product;

const openPage = (searchParams: { productId?: string | string[] }) =>
  PaymentPage({ searchParams: Promise.resolve(searchParams) });

describe("결제 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAuthMock.mockResolvedValue({
      role: "USER",
      email: "buyer@example.com",
      userId: "user-1",
    });
    listPremiumFeaturesByIdsMock.mockResolvedValue([{ label: "선물 포장" }]);
  });

  it("판매 중인 상품이면 조회한 상품과 옵션으로 주문 폼을 보여준다", async () => {
    findProductMock.mockResolvedValue(buildProduct("active"));

    render(await openPage({ productId }));

    expect(findProductMock).toHaveBeenCalledWith("64b000000000000000000001");
    expect(listPremiumFeaturesByIdsMock).toHaveBeenCalledWith(["feature-1"]);
    expect(
      screen.getByText("주문 폼 답례품 캔들 선물 포장"),
    ).toBeInTheDocument();
  });

  it.each(["soldOut", "inactive"] as const)(
    "%s 상품이면 주문 폼 대신 안내를 보여준다",
    async (status) => {
      findProductMock.mockResolvedValue(buildProduct(status));

      render(await openPage({ productId }));

      expect(screen.getByText("주문할 수 없는 상품입니다")).toBeInTheDocument();
      expect(screen.queryByText(/주문 폼/)).not.toBeInTheDocument();
    },
  );

  it("없거나 삭제된 상품이면 안내를 보여준다", async () => {
    findProductMock.mockResolvedValue(null);

    render(await openPage({ productId: "not-an-id" }));

    expect(screen.getByText("주문할 수 없는 상품입니다")).toBeInTheDocument();
  });

  it("주소에 상품 ID가 여러 번 있으면 조회하지 않고 안내를 보여준다", async () => {
    render(await openPage({ productId: [productId, productId] }));

    expect(screen.getByText("주문할 수 없는 상품입니다")).toBeInTheDocument();
    expect(findProductMock).not.toHaveBeenCalled();
  });

  it("상품 ID 없이 들어오면 재결제 화면을 보여준다", async () => {
    render(await openPage({}));

    expect(screen.getByText("재결제")).toBeInTheDocument();
  });

  it.each<{
    label: string;
    searchParams: { productId?: string };
    path: string;
  }>([
    {
      label: "상품 ID가 있으면 로그인 주소에 상품 ID를 남기고",
      searchParams: { productId },
      path: "/login?productId=64b000000000000000000001",
    },
    {
      label: "상품 ID가 없으면",
      searchParams: {},
      path: "/login",
    },
  ])(
    "로그인하지 않았을 때 $label 로그인 화면으로 보낸다",
    async ({ searchParams, path }) => {
      getAuthMock.mockResolvedValue(null);

      await expect(openPage(searchParams)).rejects.toThrow(
        new Error(`NEXT_REDIRECT:${path}`),
      );
      expect(findProductMock).not.toHaveBeenCalled();
    },
  );
});
