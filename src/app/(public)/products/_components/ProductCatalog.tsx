"use client";

import { useEffect, useRef } from "react";
import { SWRConfig } from "swr";
import { useProductList } from "../_hooks/useProductList";
import { useProductListQuery } from "../_hooks/useProductListQuery";
import { createProductListCache } from "../_utils/create-product-list-cache";
import { ProductCatalogView } from "./ProductCatalogView";
import type { PublicProductListPage } from "@/domain/product";
import type { ProductCategory, SubCategory } from "@/domain/product-category";

interface ProductCatalogProps {
  firstPage: PublicProductListPage;
  category?: ProductCategory;
  availableCategories?: ProductCategory[];
  availableSubCategories?: SubCategory[];
  initialSubCategory?: SubCategory | "all";
}

/**
 * 더보기는 버튼이 아니라 목록 하단 sentinel의 IntersectionObserver로
 * 트리거한다(LiveGuestbookSection.tsx 패턴).
 */
const ProductCatalogBody = ({
  availableSubCategories = [],
  subCategory,
  ...categoryProps
}: Omit<ProductCatalogProps, "firstPage" | "initialSubCategory"> & {
  subCategory: SubCategory | undefined;
}) => {
  const { isFiltered, resetQuery } = useProductListQuery();
  const { products, hasMore, isLoading, hasError, loadMore, retry } =
    useProductList({ category: categoryProps.category, subCategory });
  const canLoadMore = hasMore && !isLoading && !hasError;

  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  });

  useEffect(() => {
    const el = sentinelRef.current;
    if (!canLoadMore || !el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) loadMoreRef.current();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [canLoadMore]);

  return (
    <ProductCatalogView
      products={products}
      {...categoryProps}
      availableSubCategories={availableSubCategories}
      subCategory={subCategory ?? "all"}
      isFiltered={isFiltered}
      onReset={resetQuery}
      hasMore={hasMore}
      isLoading={isLoading}
      hasError={hasError}
      onRetry={retry}
      sentinelRef={sentinelRef}
    />
  );
};

// 목록을 열 때마다 새 SWR 캐시로 시작한다. 전역 캐시를 쓰면 다시 열었을 때
// 서버가 준 첫 페이지 대신 이전에 불러온 목록이 나온다.
const ProductCatalog = ({
  firstPage,
  initialSubCategory = "all",
  ...props
}: ProductCatalogProps) => {
  const { category } = props;
  const subCategory =
    initialSubCategory === "all" ? undefined : initialSubCategory;
  return (
    <SWRConfig
      key={`${category}/${initialSubCategory}`}
      value={{
        // SWRConfig는 처음 렌더링할 때만 provider를 부른다.
        provider: () =>
          createProductListCache({ category, subCategory }, firstPage),
      }}
    >
      <ProductCatalogBody {...props} subCategory={subCategory} />
    </SWRConfig>
  );
};

export { ProductCatalog };
