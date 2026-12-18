import {
  Children,
  isValidElement,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Product } from "@/domain/product";
import type { AvailableSubCategory } from "@/domain/product-category";

const { getPopularProductsServiceMock, getAvailableSubCategoriesServiceMock } =
  vi.hoisted(() => ({
    getPopularProductsServiceMock: vi.fn(),
    getAvailableSubCategoriesServiceMock: vi.fn(),
  }));

vi.mock("@/server/data/product", () => ({
  getPopularProductsService: getPopularProductsServiceMock,
  getAvailableSubCategoriesService: getAvailableSubCategoriesServiceMock,
}));

vi.mock("./_components/PromotionHero", () => ({
  PromotionHero: () => <div>hero</div>,
}));
vi.mock("./_components/LiveDemoSection", () => ({
  LiveDemoSection: () => <div>live-demo</div>,
}));
vi.mock("@/ui/components/molecules/ProductCard", () => ({
  ProductCard: ({ product }: { product: Product }) => (
    <div>card-{product._id}</div>
  ),
}));

import HomePage, { revalidate } from "./page";
import { PopularProductsSection } from "./_components/PopularProductsSection";
import { SubCategoryNavigationSection } from "./_components/SubCategoryNavigationSection";

function sectionProps<Props>(
  page: ReactElement<{ children: ReactNode }>,
  section: ComponentType<Props>,
): Props {
  for (const child of Children.toArray(page.props.children)) {
    if (isValidElement<Props>(child) && child.type === section)
      return child.props;
  }
  throw new Error("홈 구역이 없습니다");
}

describe("홈 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getPopularProductsServiceMock.mockResolvedValue([]);
    getAvailableSubCategoriesServiceMock.mockResolvedValue([]);
  });

  it("10분 ISR 주기를 사용한다", () => {
    expect(revalidate).toBe(600);
  });

  it("인기 상품과 공개 서브카테고리를 조회해 각 구역에 전달한다", async () => {
    getPopularProductsServiceMock.mockResolvedValue([
      { _id: "product-1" } as Product,
    ]);
    getAvailableSubCategoriesServiceMock.mockResolvedValue([
      { category: "mobile-invitation", subCategory: "wedding" },
    ] satisfies AvailableSubCategory[]);

    const page = await HomePage();
    render(page);

    expect(getPopularProductsServiceMock).toHaveBeenCalledOnce();
    expect(getAvailableSubCategoriesServiceMock).toHaveBeenCalledOnce();
    expect(sectionProps(page, PopularProductsSection).products).toEqual([
      { _id: "product-1" },
    ]);
    expect(
      sectionProps(page, SubCategoryNavigationSection).availableSubCategories,
    ).toEqual([{ category: "mobile-invitation", subCategory: "wedding" }]);
  });

  it("인기 상품 조회가 실패해도 빈 목록으로 렌더링한다", async () => {
    getPopularProductsServiceMock.mockRejectedValue(new Error("boom"));

    const page = await HomePage();
    render(page);

    expect(sectionProps(page, PopularProductsSection).products).toEqual([]);
  });

  it("서브카테고리 조회가 실패하면 null을 넘겨 정적 폴백에 맡긴다", async () => {
    getAvailableSubCategoriesServiceMock.mockRejectedValue(new Error("boom"));

    const page = await HomePage();
    render(page);

    expect(
      sectionProps(page, SubCategoryNavigationSection).availableSubCategories,
    ).toBeNull();
  });
});

const AVAILABLE_SUB_CATEGORIES: AvailableSubCategory[] = [
  { category: "mobile-invitation", subCategory: "wedding" },
];

const buildProduct = (overrides?: Partial<Product>): Product =>
  ({
    _id: "product-1",
    price: 10000,
    title: "봄맞이 청첩장",
    ...overrides,
  }) as Product;

const buildProducts = (count: number): Product[] =>
  Array.from({ length: count }, (_, i) =>
    buildProduct({ _id: `product-${i + 1}` }),
  );

describe("홈 화면 구성", () => {
  it("hero와 라이브 데모 섹션은 항상 렌더링한다", async () => {
    getPopularProductsServiceMock.mockResolvedValue([]);
    getAvailableSubCategoriesServiceMock.mockResolvedValue(
      AVAILABLE_SUB_CATEGORIES,
    );
    render(await HomePage());

    expect(screen.getByText("hero")).toBeInTheDocument();
    expect(screen.getByText("live-demo")).toBeInTheDocument();
  });

  it("SubCategoryNavigationSection → 인기 상품 순서로 배치된다", async () => {
    getPopularProductsServiceMock.mockResolvedValue(buildProducts(3));
    getAvailableSubCategoriesServiceMock.mockResolvedValue(
      AVAILABLE_SUB_CATEGORIES,
    );
    render(await HomePage());

    const html = document.body.innerHTML;
    const subCategoryNavIndex = html.indexOf("카테고리 둘러보기");
    const popularSectionIndex = html.indexOf("인기 상품");

    expect(subCategoryNavIndex).toBeGreaterThan(-1);
    expect(popularSectionIndex).toBeGreaterThan(subCategoryNavIndex);
  });

  it("공개 상품이 없으면 카테고리 둘러보기 섹션이 빠진 채 렌더된다", async () => {
    getPopularProductsServiceMock.mockResolvedValue([]);
    getAvailableSubCategoriesServiceMock.mockResolvedValue([]);
    render(await HomePage());

    expect(screen.queryByText("카테고리 둘러보기")).toBeNull();
    expect(screen.getByText("hero")).toBeInTheDocument();
  });
});
