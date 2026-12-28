import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { buildProductCardInput } from "@test/support/factories/build-product-card-input";
import type { ProductCardData } from "@/domain/get-product-card-data";
import { Products } from "./Products";

const buildProducts = (count: number): ProductCardData[] =>
  Array.from({ length: count }, (_, i) =>
    buildProductCardInput({ id: `product-${i + 1}`, title: `상품 ${i + 1}` }),
  );

describe("Products", () => {
  it("상품이 1개여도 제목과 같은 이름의 영역에 카드를 보여준다", () => {
    render(<Products title="신상품" products={buildProducts(1)} />);

    expect(screen.getByRole("heading", { name: "신상품" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "신상품" })).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("상품이 없으면 아무것도 보여주지 않는다", () => {
    const { container } = render(<Products title="신상품" products={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("isRanked면 받은 순서대로 순위를 붙인다", () => {
    render(<Products title="인기 상품" products={buildProducts(7)} isRanked />);

    const cards = screen.getAllByRole("link");
    expect(cards).toHaveLength(7);
    expect(cards[0]).toHaveTextContent("상품 1");
    expect(cards[0]).toHaveTextContent("인기 1위");
    expect(cards[6]).toHaveTextContent("상품 7");
    expect(cards[6]).toHaveTextContent("인기 7위");
  });

  it("isRanked를 넘기지 않으면 순위를 붙이지 않는다", () => {
    render(<Products title="신상품" products={buildProducts(2)} />);

    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.queryByText(/인기 \d+위/)).not.toBeInTheDocument();
  });
});
