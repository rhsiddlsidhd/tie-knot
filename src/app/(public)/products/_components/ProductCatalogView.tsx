"use client";

import { getProductCardData } from "@/domain/get-product-card-data";
import type { ReactNode, RefObject } from "react";
import { ProductGrid } from "@/ui/components/organisms/ProductGrid";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { Button } from "@/ui/components/ui/button";
import { Empty, EmptyDescription } from "@/ui/components/ui/empty";
import { ProductCatalogEmptyState } from "./ProductCatalogEmptyState";
import { ProductFilters } from "./ProductFilters";
import type { Product } from "@/domain/product";
import type { ProductListUrlQuery } from "../_utils/product-list-query";

import type { ProductCategory, SubCategory } from "@/domain/product-category";

interface ProductCatalogViewProps {
  products: Product[];
  category?: ProductCategory;
  availableCategories?: ProductCategory[];
  availableSubCategories?: SubCategory[];
  subCategory: SubCategory | "all";
  query: ProductListUrlQuery;
  onQueryChange?: (query: Partial<ProductListUrlQuery>) => void;
  /** 검색어나 가격대가 기본값이 아닌지 */
  isFiltered: boolean;
  onReset?: () => void;
  isSearchable?: boolean;
  autoFocus?: boolean;
  /** 결과가 없을 때 기본 안내 대신 보여줄 내용 */
  emptyState?: ReactNode;
  hasMore: boolean;
  isLoading: boolean;
  hasError: boolean;
  onRetry?: () => void;
  sentinelRef?: RefObject<HTMLDivElement | null>;
}

const ProductCatalogView = ({
  products,
  availableSubCategories = [],
  subCategory,
  isFiltered,
  onReset,
  emptyState,
  hasMore,
  isLoading,
  hasError,
  onRetry,
  sentinelRef,
  ...filterProps
}: ProductCatalogViewProps) => {
  const { category } = filterProps;
  const isEmpty = products.length === 0 && !isLoading && !hasError;
  const emptyContent =
    emptyState ??
    (category && !isFiltered && (
      <ProductCatalogEmptyState
        category={category}
        subCategory={subCategory}
        hasCategoryProducts={availableSubCategories.length > 0}
      />
    ));

  return (
    <>
      <ProductFilters {...filterProps} subCategory={subCategory} />

      {isEmpty && emptyContent
        ? emptyContent
        : (isEmpty || products.length > 0) && (
            <ProductGrid
              data={products.map(getProductCardData)}
              {...(isFiltered && onReset ? { onReset } : {})}
            />
          )}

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
      {isLoading && (
        <div role="status">
          <TypographyMuted className="py-4 text-center">
            불러오는 중...
          </TypographyMuted>
        </div>
      )}
      {hasError && (
        <Empty role="alert">
          <EmptyDescription>
            상품을 불러오지 못했어요. 잠시 후 다시 시도해주세요.
          </EmptyDescription>
          <Button type="button" variant="outline" onClick={onRetry}>
            다시 시도
          </Button>
        </Empty>
      )}
    </>
  );
};

export { ProductCatalogView };
