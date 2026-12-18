import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { ProductListView } from "./ProductListView";

const searchParams = vi.hoisted(() => new URLSearchParams());
vi.mock("next/navigation", () => ({ useSearchParams: () => searchParams }));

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
