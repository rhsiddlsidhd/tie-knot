"use client";

import { Suspense, type ReactNode } from "react";
import { SWRConfig } from "swr";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ProductCatalogView } from "../../_components/ProductCatalogView";
import { ProductFilters } from "../../_components/ProductFilters";
import { useProductList } from "../../_hooks/useProductList";
import { useProductListQuery } from "../../_hooks/useProductListQuery";
import { DEFAULT_QUERY } from "../../_utils/product-list-query";
import { SearchEmptyState } from "./SearchEmptyState";

const ProductSearchBody = () => {
  const { query, isFiltered, setQuery } = useProductListQuery();
  const { q, price } = query;
  const { products, hasMore, isLoading, hasError, retry, sentinelRef } =
    useProductList({}, q ? query : null);

  // 가격대를 골라 결과가 없으면 목록 화면과 같은 필터 초기화 안내를 보여준다.
  let emptyState: ReactNode;
  if (!q) {
    emptyState = <TypographyMuted>검색어를 입력해주세요</TypographyMuted>;
  } else if (price === DEFAULT_QUERY.price) {
    emptyState = <SearchEmptyState query={q} />;
  }

  return (
    <ProductCatalogView
      products={products}
      subCategory="all"
      query={query}
      onQueryChange={setQuery}
      autoFocus={!q}
      isFiltered={isFiltered}
      onReset={() => setQuery({ price: DEFAULT_QUERY.price })}
      emptyState={emptyState}
      hasMore={hasMore}
      isLoading={isLoading}
      hasError={hasError}
      onRetry={retry}
      sentinelRef={sentinelRef}
    />
  );
};

// 화면을 열 때마다 새 SWR 캐시로 시작해 이전에 불러온 결과를 보여주지 않는다.
const ProductSearch = () => (
  <SWRConfig value={{ provider: () => new Map() }}>
    {/* 정적 HTML을 만들 때는 주소의 조건을 알 수 없어 기본 조건의 필터만 넣는다. */}
    <Suspense
      fallback={<ProductFilters subCategory="all" query={DEFAULT_QUERY} />}
    >
      <ProductSearchBody />
    </Suspense>
  </SWRConfig>
);

export { ProductSearch };
