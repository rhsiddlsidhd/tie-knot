"use client";

import { getProductCardData } from "@/domain/get-product-card-data";
import type { RefObject } from "react";
import { initialFilterState } from "@/client/context/product-filter/reducer";
import { ProductFilterProvider } from "@/client/context/product-filter/ProductFilterProvider";
import { useProductFilter } from "@/client/context/product-filter/useProductFilter";
import { useVisibleProducts } from "../_hooks/useVisibleProducts";
import { ProductGrid } from "@/ui/components/organisms/ProductGrid";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ProductFilters } from "./ProductFilters";
import type { Product } from "@/domain/product";
import type { PremiumFeature } from "@/domain/premium-feature";

import type { ProductCategory, SubCategory } from "@/domain/product-category";

interface ProductCatalogViewProps {
  products: Product[];
  category: ProductCategory;
  premiumFeatures: PremiumFeature[];
  availableSubCategories: SubCategory[];
  subCategory: SubCategory | "all";
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: RefObject<HTMLDivElement | null>;
}

const ProductCatalogViewBody = ({
  products,
  category,
  premiumFeatures,
  availableSubCategories,
  subCategory,
  hasMore,
  isLoadingMore,
  sentinelRef,
}: ProductCatalogViewProps) => {
  const [state, dispatch] = useProductFilter();
  const { visibleProducts } = useVisibleProducts({ state, data: products });

  return (
    <>
      {/* Filters */}
      <ProductFilters
        data={products}
        category={category}
        subCategory={subCategory}
        availableSubCategories={availableSubCategories}
        premiumFeatures={premiumFeatures}
        state={state}
        dispatch={dispatch}
      />
      {/* Product Grid */}
      <ProductGrid
        data={visibleProducts.map(getProductCardData)}
        {...(products.length
          ? { onReset: () => dispatch({ type: "RESET_ALL" }) }
          : {})}
      />

      {/* 더보기 자동 로드 트리거 — 목록 하단에 닿으면 IntersectionObserver가 다음
          페이지를 요청한다(LiveGuestbookSection.tsx와 동일 패턴, 버튼 없음). */}
      {hasMore && (
        <div
          ref={sentinelRef}
          data-testid="load-more-sentinel"
          className="h-4"
          aria-hidden="true"
        />
      )}
      {isLoadingMore && (
        <TypographyMuted className="py-4 text-center">
          불러오는 중...
        </TypographyMuted>
      )}
    </>
  );
};

const ProductCatalogView = ({
  products,
  category,
  premiumFeatures,
  availableSubCategories,
  subCategory,
  hasMore,
  isLoadingMore,
  sentinelRef,
}: ProductCatalogViewProps) => {
  return (
    <ProductFilterProvider initialValue={initialFilterState}>
      <ProductCatalogViewBody
        products={products}
        category={category}
        premiumFeatures={premiumFeatures}
        availableSubCategories={availableSubCategories}
        subCategory={subCategory}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        sentinelRef={sentinelRef}
      />
    </ProductFilterProvider>
  );
};

export { ProductCatalogView };
