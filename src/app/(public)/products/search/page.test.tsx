import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

import ProductSearchPage, * as pageModule from "./page";

describe("상품 검색 페이지", () => {
  it("metadata의 title은 상품 검색이다", () => {
    expect(pageModule).toHaveProperty("metadata.title", "상품 검색");
  });

  it("상품 검색 제목을 level 1 heading으로 보여준다", () => {
    render(<ProductSearchPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "상품 검색" }),
    ).toBeInTheDocument();
  });
});
