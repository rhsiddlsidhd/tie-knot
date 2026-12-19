import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import AdminLayout from "../../layout";
import { ProductListView } from "./ProductListView";

const searchParams = vi.hoisted(() => new URLSearchParams());
vi.mock("../../_components/AdminModal", () => ({
  AdminModal: (): null => null,
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin/products",
  useSearchParams: () => searchParams,
}));

it("URL에서 휴지통을 선택하면 상품 목록 대신 휴지통만 표시한다", () => {
  searchParams.delete("softDeleted");
  const view = <ProductListView active="상품 목록" trash="휴지통" />;
  const { rerender } = render(view);
  expect(screen.getByText("상품 목록")).toBeInTheDocument();
  expect(screen.queryByText("휴지통")).not.toBeInTheDocument();

  searchParams.set("softDeleted", "true");
  rerender(<ProductListView active="상품 목록" trash="휴지통" />);
  expect(screen.getByText("휴지통")).toBeInTheDocument();
  expect(screen.queryByText("상품 목록")).not.toBeInTheDocument();
});

it("휴지통에서는 상품 목록 뒤에 현재 위치를 표시하고 일반 목록으로 돌아오면 지운다", () => {
  searchParams.set("softDeleted", "true");
  const page = () => (
    <AdminLayout>
      <ProductListView active="목록" trash="삭제 상품" />
    </AdminLayout>
  );
  const { rerender } = render(page());
  const breadcrumb = screen.getByRole("navigation", { name: "breadcrumb" });
  expect(breadcrumb).toHaveTextContent(/^상품 목록휴지통$/);
  expect(breadcrumb.querySelector("a")).toHaveAttribute(
    "href",
    "/admin/products",
  );
  expect(
    breadcrumb.querySelector('[data-slot="breadcrumb-separator"]'),
  ).toBeInTheDocument();
  expect(breadcrumb.querySelector('[aria-current="page"]')).toHaveTextContent(
    "휴지통",
  );
  searchParams.delete("softDeleted");
  rerender(page());
  expect(breadcrumb).toHaveTextContent(/^상품 목록$/);
  expect(
    breadcrumb.querySelector('[data-slot="breadcrumb-separator"]'),
  ).toBeNull();
});
