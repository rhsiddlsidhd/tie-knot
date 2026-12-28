"use client";

import { useEffect, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { fetcher } from "@/client/fetcher";
import { usePremiumFeature } from "@/client/hooks/usePremiumFeature";
import { ProductCatalogView } from "./ProductCatalogView";
import type { PublicProductListPage } from "@/domain/product";
import type { ProductCategory, SubCategory } from "@/domain/product-category";

const buildKey = ({
  category,
  subCategory,
  cursor,
}: {
  category?: ProductCategory | undefined;
  subCategory?: SubCategory;
  cursor?: string;
}) => {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (subCategory) params.set("subCategory", subCategory);
  if (cursor) params.set("cursor", cursor);
  const query = params.toString();
  return query ? `/api/products?${query}` : "/api/products";
};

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
const ProductCatalog = ({
  firstPage,
  availableSubCategories = [],
  initialSubCategory = "all",
  ...categoryProps
}: ProductCatalogProps) => {
  const { category } = categoryProps;
  const filters =
    initialSubCategory === "all"
      ? { category }
      : { category, subCategory: initialSubCategory };

  const { data, size, setSize, isValidating } =
    useSWRInfinite<PublicProductListPage>(
      (pageIndex, previousPage: PublicProductListPage | null) => {
        if (pageIndex === 0) return buildKey(filters);
        if (!previousPage?.nextCursor) return null;
        return buildKey({
          ...filters,
          cursor: previousPage.nextCursor,
        });
      },
      fetcher,
      {
        fallbackData: [firstPage],
        revalidateFirstPage: false,
        revalidateOnMount: false,
      },
    );

  const { premiumFeatures } = usePremiumFeature();

  const pages = data ?? [firstPage];
  const products = pages.flatMap((page) => page.items);
  const hasMore = Boolean(pages.at(-1)?.nextCursor);

  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasMore || isValidating) return;
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSize(size + 1);
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isValidating, size, setSize]);

  return (
    <ProductCatalogView
      products={products}
      {...categoryProps}
      premiumFeatures={premiumFeatures}
      availableSubCategories={availableSubCategories}
      subCategory={initialSubCategory}
      hasMore={hasMore}
      isLoadingMore={isValidating}
      sentinelRef={sentinelRef}
    />
  );
};

export { ProductCatalog };
