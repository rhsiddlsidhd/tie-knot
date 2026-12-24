import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { Product } from "@/domain/product";

const { verifySessionMock, findAdminProductMock, notFoundMock } = vi.hoisted(
  () => ({
    verifySessionMock: vi.fn(),
    findAdminProductMock: vi.fn(),
    notFoundMock: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
  }),
);

vi.mock("next/navigation", () => ({ notFound: notFoundMock }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/product", () => ({
  findAdminProduct: findAdminProductMock,
}));
vi.mock("./_components/ProductEditForm", () => ({
  ProductEditForm: ({ product }: { product: Product }) => (
    <div>
      수정 폼:{product.id}:{product.title}
    </div>
  ),
}));

import ProductEditPage from "./page";

const product = {
  id: "product-1",
  title: "봄맞이 청첩장",
} as Product;

const renderPage = async (id = "product-1") =>
  render(await ProductEditPage({ params: Promise.resolve({ id }) }));

describe("상품 수정 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    findAdminProductMock.mockResolvedValue(product);
  });

  it("ADMIN 권한을 확인하고 조회한 상품 값으로 수정 폼을 보여준다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(findAdminProductMock).toHaveBeenCalledWith("product-1");
    expect(
      screen.getByRole("heading", { name: "상품 수정" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("수정 폼:product-1:봄맞이 청첩장"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
  });

  it("공용 머리말에 제목·설명과 상품 목록 링크를 보여준다", async () => {
    const { container } = await renderPage();

    const header = container.querySelector<HTMLElement>(
      "[data-slot='admin-page-header']",
    );
    if (!header) throw new Error("머리말을 찾지 못했습니다");
    expect(
      within(header).getByRole("heading", { level: 1, name: "상품 수정" }),
    ).toBeVisible();
    expect(within(header).getByText("상품 정보를 수정합니다.")).toBeVisible();
    expect(
      within(header).getByRole("link", { name: "상품 목록" }),
    ).toHaveAttribute("href", "/admin/products");
  });

  it("상품이 없거나 휴지통에 있으면 notFound로 처리한다", async () => {
    findAdminProductMock.mockResolvedValue(null);

    await expect(
      ProductEditPage({ params: Promise.resolve({ id: "missing" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("인증에 실패하면(verifySession이 throw) 상품을 조회하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(
      ProductEditPage({ params: Promise.resolve({ id: "product-1" }) }),
    ).rejects.toThrow("redirect");
    expect(findAdminProductMock).not.toHaveBeenCalled();
  });
});
