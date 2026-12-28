import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { buildProductCardInput } from "@test/support/factories/build-product-card-input";
import { ProductCard } from "@/ui/components/molecules/ProductCard";

describe("ProductCard", () => {
  it("전달받은 최종 가격과 할인 문구를 표시한다", () => {
    render(
      <ProductCard
        product={buildProductCardInput({
          priceLabel: "8,500원",
          discountLabel: "15% OFF",
          originalPriceLabel: "10,000원",
        })}
      />,
    );
    expect(screen.getByText("8,500원")).toBeInTheDocument();
    expect(screen.getByText("10,000원")).toHaveClass("line-through");
    expect(screen.getByText("15% OFF")).toBeInTheDocument();
  });
  it("상세 페이지로 이동하는 링크를 렌더링한다", () => {
    render(<ProductCard product={buildProductCardInput()} />);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/products/invitation/product-1");
  });

  it("할인이 없으면 원가만 표시하고 할인 배지/취소선을 렌더링하지 않는다", () => {
    render(<ProductCard product={buildProductCardInput()} />);
    expect(screen.getByText("10,000원")).toBeInTheDocument();
    expect(screen.queryByText(/%|할인/)).not.toBeInTheDocument();
  });

  it("무료 문구를 그대로 표시한다", () => {
    render(
      <ProductCard product={buildProductCardInput({ priceLabel: "무료" })} />,
    );
    expect(screen.getByText("무료")).toBeInTheDocument();
  });

  it("isPremium이면 Premium 배지를 렌더링한다", () => {
    render(
      <ProductCard product={buildProductCardInput({ isPremium: true })} />,
    );

    expect(screen.getByText("Premium")).toBeInTheDocument();
    expect(screen.queryByText("추천")).not.toBeInTheDocument();
  });

  it("isFeatured면 추천 배지를 렌더링한다", () => {
    render(
      <ProductCard product={buildProductCardInput({ isFeatured: true })} />,
    );

    expect(screen.getByText("추천")).toBeInTheDocument();
    expect(screen.queryByText("Premium")).not.toBeInTheDocument();
  });

  it("isPremium/isFeatured 둘 다 아니면 배지를 렌더링하지 않는다", () => {
    render(
      <ProductCard
        product={buildProductCardInput({ isPremium: false, isFeatured: false })}
      />,
    );

    expect(screen.queryByText("Premium")).not.toBeInTheDocument();
    expect(screen.queryByText("추천")).not.toBeInTheDocument();
  });

  it("likes가 비어있으면 좋아요 0으로 표시한다", () => {
    render(<ProductCard product={buildProductCardInput({ likeCount: 0 })} />);

    expect(screen.getByText("좋아요 0")).toBeInTheDocument();
  });

  it("likes 개수를 그대로 표시한다", () => {
    render(<ProductCard product={buildProductCardInput({ likeCount: 3 })} />);

    expect(screen.getByText("좋아요 3")).toBeInTheDocument();
  });

  it("subCategory 라벨을 표시한다", () => {
    render(
      <ProductCard
        product={buildProductCardInput({ subCategoryLabel: "청첩장" })}
      />,
    );

    expect(screen.getByText("청첩장")).toBeInTheDocument();
  });

  it("제목을 표시한다", () => {
    render(
      <ProductCard product={buildProductCardInput({ title: "여름 청첩장" })} />,
    );

    expect(
      screen.getByRole("heading", { name: "여름 청첩장" }),
    ).toBeInTheDocument();
  });

  it("rank 미전달 시 순위 배지를 렌더링하지 않는다", () => {
    render(<ProductCard product={buildProductCardInput()} />);

    expect(screen.queryByText("1")).not.toBeInTheDocument();
    expect(screen.queryByText(/인기 \d+위/)).not.toBeInTheDocument();
  });

  it("rank={1} 전달 시 순위 배지를 보여주고 순위를 한 번만 읽는다", () => {
    render(<ProductCard product={buildProductCardInput()} rank={1} />);

    expect(screen.getByText("1")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("인기 1위")).not.toHaveAttribute("aria-hidden");
  });

  it("loading 미전달 시 이미지를 지연 로딩한다", () => {
    render(<ProductCard product={buildProductCardInput()} />);

    expect(screen.getByRole("img")).toHaveAttribute("loading", "lazy");
  });

  it("loading=eager 전달 시 이미지를 바로 받는다", () => {
    render(<ProductCard product={buildProductCardInput()} loading="eager" />);

    expect(screen.getByRole("img")).toHaveAttribute("loading", "eager");
  });
});
