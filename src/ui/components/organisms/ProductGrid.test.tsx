import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { buildProductCardInput } from "@test/support/factories/build-product-card-input";
import { ProductGrid } from "@/ui/components/organisms/ProductGrid";

describe("ProductGrid", () => {
  it("상품이 있으면 카드를 렌더링한다", () => {
    render(<ProductGrid data={[buildProductCardInput()]} />);

    expect(screen.getByText("봄맞이 청첩장")).toBeInTheDocument();
  });

  it("카테고리에 상품 자체가 없으면 '준비 중' 빈 상태를 렌더링한다(필터 초기화 버튼 없음)", () => {
    render(<ProductGrid data={[]} />);

    expect(screen.getByText("상품을 준비 중에 있습니다")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "필터 초기화" }),
    ).not.toBeInTheDocument();
  });

  it("상품은 있지만 필터 조건에 안 맞으면 '조건에 맞는 상품 없음' 빈 상태 + 필터 초기화 버튼을 렌더링한다", () => {
    const onReset = vi.fn();
    render(<ProductGrid data={[]} onReset={onReset} />);

    expect(screen.getByText("조건에 맞는 상품이 없어요")).toBeInTheDocument();
    const resetButton = screen.getByRole("button", { name: "필터 초기화" });
    resetButton.click();
    expect(onReset).toHaveBeenCalledOnce();
  });

  // feat/popular-products-section 회귀: ProductGrid는 ProductCard에 rank를
  // 넘기지 않는 기존 소비처 2곳(01_ui_flow.md §5.2) 중 하나다. rank가
  // optional이라도 카드 내부에서 실수로 index 기반 rank를 흘려보내면 검색
  // 결과/카탈로그 그리드에도 순위 배지가 잘못 붙는다 — 그 무회귀를 확인한다.
  it("rank를 넘기지 않으므로 카드에 순위 배지가 렌더되지 않는다 (ProductCard rank 추가 무회귀)", () => {
    render(
      <ProductGrid
        data={[
          buildProductCardInput(),
          buildProductCardInput({ _id: "product-2", title: "두 번째 상품" }),
        ]}
      />,
    );

    expect(screen.queryByText(/^인기 \d+위$/)).not.toBeInTheDocument();
    expect(screen.queryByText("1")).not.toBeInTheDocument();
  });
});
