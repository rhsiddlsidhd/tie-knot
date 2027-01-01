"use client";

import { Suspense } from "react";
import { SWRConfig } from "swr";
import { useProductList } from "../_hooks/useProductList";
import { useProductListQuery } from "../_hooks/useProductListQuery";
import { createProductListCache } from "../_utils/create-product-list-cache";
import { DEFAULT_QUERY } from "../_utils/product-list-query";
import { ProductCatalogView } from "./ProductCatalogView";
import type { PublicProductList } from "@/domain/product";
import type { ProductCategory, SubCategory } from "@/domain/product-category";

interface ProductCatalogProps {
  initialList: PublicProductList;
  category?: ProductCategory;
  availableCategories?: ProductCategory[];
  availableSubCategories?: SubCategory[];
  initialSubCategory?: SubCategory | "all";
}

const ProductCatalogBody = ({
  subCategory,
  ...categoryProps
}: Omit<ProductCatalogProps, "initialList" | "initialSubCategory"> & {
  subCategory: SubCategory | undefined;
  isSearchable: boolean;
}) => {
  const { category, isSearchable } = categoryProps;
  const { query, isFiltered, setQuery, resetQuery } = useProductListQuery({
    isSearchable,
  });
  const { products, hasMore, isLoading, hasError, retry, sentinelRef } =
    useProductList({ category, subCategory }, query);

  return (
    <ProductCatalogView
      products={products}
      {...categoryProps}
      subCategory={subCategory ?? "all"}
      query={query}
      onQueryChange={setQuery}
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
  initialList,
  initialSubCategory = "all",
  ...props
}: ProductCatalogProps) => {
  const { category } = props;
  // 전체 상품에서는 검색 화면으로 보내고, 분류 화면에서는 그 안에서 검색한다.
  const isSearchable = category !== undefined;
  const subCategory =
    initialSubCategory === "all" ? undefined : initialSubCategory;
  return (
    <SWRConfig
      key={`${category}/${initialSubCategory}`}
      value={{
        // SWRConfig는 처음 렌더링할 때만 provider를 부른다.
        provider: () =>
          createProductListCache({ category, subCategory }, initialList),
      }}
    >
      {/* 정적 HTML을 만들 때는 주소의 조건을 알 수 없어 조건 없는 첫 페이지를 넣는다. */}
      <Suspense
        fallback={
          <ProductCatalogView
            {...props}
            isSearchable={isSearchable}
            products={initialList.items}
            subCategory={initialSubCategory}
            query={DEFAULT_QUERY}
            isFiltered={false}
            hasMore={initialList.nextCursor !== null}
            isLoading={false}
            hasError={false}
          />
        }
      >
        <ProductCatalogBody
          {...props}
          isSearchable={isSearchable}
          subCategory={subCategory}
        />
      </Suspense>
    </SWRConfig>
  );
};

export { ProductCatalog };
