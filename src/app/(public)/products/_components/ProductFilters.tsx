"use client";

import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchInputBar } from "@/ui/components/molecules/SearchInputBar";
import { Button } from "@/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/components/ui/dropdown-menu";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { TypographySmall } from "@/ui/components/atoms/TypographySmall";

import {
  buildListHref,
  type ProductListUrlQuery,
} from "../_utils/product-list-query";

import { useState } from "react";

import type { ProductSortType } from "@/domain/product";

import { SEARCH_TERM_MAX_LENGTH } from "@/domain/search";
import { ROUTES } from "@/domain/route";

import type { SubCategory, ProductCategory } from "@/domain/product-category";
import {
  PRODUCT_SORT_OPTIONS,
  PRODUCT_PRICE_OPTIONS,
  PRODUCT_SORT_KEYS,
  PRODUCT_PRICE_KEYS,
} from "@/domain/product";
import {
  PRODUCT_CATEGORY_LABELS,
  getSubCategoryOptions,
} from "@/domain/product-category";

/**
 * 모든 조건은 URL이 소유한다. 검색어, 정렬, 가격대는 query로 받고 onQueryChange로 바꿔
 * 목록만 다시 조회하고, 서브카테고리는 router.push로 그 경로에 옮겨 가 Server Component가
 * 첫 페이지를 렌더한다. 선택에 따라 버튼이 생기거나 사라지지 않도록 상품이 없는
 * 서브카테고리도 항상 보여준다. 가격대를 고른 주소로 열면 상세 필터를 펼친 채 시작한다.
 * category가 없는 전체 상품 화면에서는 카테고리 목록으로 가는 링크를 대신 보여준다.
 * isSearchable이 false면 검색창 대신 상품 검색 화면으로 가는 링크를 보여준다.
 */
const ProductFilters = ({
  category,
  availableCategories = [],
  subCategory,
  query,
  onQueryChange,
  isSearchable = true,
  autoFocus = false,
}: {
  category?: ProductCategory;
  availableCategories?: ProductCategory[];
  subCategory: SubCategory | "all";
  query: ProductListUrlQuery;
  onQueryChange?: (query: Partial<ProductListUrlQuery>) => void;
  isSearchable?: boolean;
  /** 처음 열 때 검색창에 포커스를 둘지 */
  autoFocus?: boolean;
}) => {
  const router = useRouter();
  const { q, sort, price } = query;
  const [showAdvanced, setShowAdvanced] = useState<boolean>(price !== "ALL");

  // hydration 전에 입력한 검색어는 정적 HTML의 fallback이 교체될 때 사라져 입력을 막는다.
  // 링크는 그때도 동작하므로 막지 않는다.
  const isInert = !onQueryChange;

  return (
    <div className="mb-8 space-y-4">
      {isSearchable ? (
        <div className="max-w-md" inert={isInert}>
          <SearchInputBar
            label="상품 검색"
            query={q}
            onSearch={(nextSearch) => onQueryChange?.({ q: nextSearch })}
            placeholder="상품 이름이나 초성으로 검색"
            maxLength={SEARCH_TERM_MAX_LENGTH}
            autoFocus={autoFocus}
          />
        </div>
      ) : (
        <Button variant="outline" asChild>
          <Link href={ROUTES.products.search}>
            <Search className="h-4 w-4" />
            상품 검색
          </Link>
        </Button>
      )}

      <TypographyMuted className="mt-1">
        원하는 스타일과 기준을 선택해보세요
      </TypographyMuted>

      <div
        className="flex flex-wrap gap-2 empty:hidden"
        inert={isInert && category !== undefined}
      >
        {category
          ? getSubCategoryOptions(category, true).map((option) => (
              <Button
                key={option.value}
                variant={subCategory === option.value ? "default" : "outline"}
                aria-pressed={subCategory === option.value}
                onClick={() =>
                  router.push(
                    buildListHref(
                      option.value === "all"
                        ? ROUTES.products.byCategory(category)
                        : ROUTES.products.bySubCategory(category, option.value),
                    ),
                  )
                }
                size="sm"
              >
                {option.label}
              </Button>
            ))
          : availableCategories.map((value) => (
              <Button key={value} variant="outline" size="sm" asChild>
                <Link href={ROUTES.products.byCategory(value)}>
                  {PRODUCT_CATEGORY_LABELS[value]}
                </Link>
              </Button>
            ))}
      </div>

      <div className="flex gap-2" inert={isInert}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="min-w-35 justify-between bg-transparent"
            >
              <span className="flex items-center gap-2">
                {PRODUCT_SORT_OPTIONS[sort]}
              </span>
              <ChevronDown className="h-4 w-4 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-40">
            <DropdownMenuRadioGroup
              value={sort}
              onValueChange={(value) =>
                onQueryChange?.({ sort: value as ProductSortType })
              }
            >
              {PRODUCT_SORT_KEYS.map((value) => (
                <DropdownMenuRadioItem value={value} key={value}>
                  {PRODUCT_SORT_OPTIONS[value]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="outline"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="h-full min-w-35 gap-2"
        >
          <SlidersHorizontal className="h-4 w-4" />
          상세 필터
        </Button>
      </div>

      {showAdvanced && (
        <div
          className="border-border bg-muted/30 space-y-4 rounded-lg border p-4"
          inert={isInert}
        >
          <div className="space-y-2">
            <TypographySmall className="font-medium">가격대</TypographySmall>
            <div className="flex flex-wrap gap-2">
              {PRODUCT_PRICE_KEYS.map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={price === value ? "default" : "outline"}
                  aria-pressed={price === value}
                  onClick={() => onQueryChange?.({ price: value })}
                >
                  {PRODUCT_PRICE_OPTIONS[value]}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              className="cursor-pointer"
              variant="outline"
              size="sm"
              onClick={() => onQueryChange?.({ price: "ALL" })}
            >
              필터 초기화
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export { ProductFilters };
