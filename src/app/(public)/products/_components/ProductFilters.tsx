"use client";

import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AutoCompleteList } from "@/ui/components/atoms/AutoCompleteList";
import { Command, CommandInput } from "@/ui/components/ui/command";
import { Button } from "@/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/ui/components/ui/dropdown-menu";
import { Badge } from "@/ui/components/ui/badge";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { TypographySmall } from "@/ui/components/atoms/TypographySmall";

import { useSuggestProducts } from "../_hooks/useSuggestProducts";

import type { Dispatch } from "react";
import { useState } from "react";

import type {
  ProductFilterState,
  ProductFilterAction,
} from "@/client/context/product-filter/type";
import type { Product, ProductSortType } from "@/domain/product";
import type { PremiumFeature } from "@/domain/premium-feature";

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
  SUB_CATEGORY_LABELS,
  SUB_CATEGORY_MAP,
} from "@/domain/product-category";

/**
 * subCategory 필터는 URL searchParams가 소유한다(OrderFilters.tsx와 동일 패턴) —
 * 탭 클릭 시 dispatch가 아니라 router.push로 URL을 갱신해 Server Component가 1페이지를
 * 다시 렌더하고, 목록의 더보기 누적분도 함께 리셋된다. availableSubCategories도 로드된
 * 일부 데이터가 아니라 서버가 카테고리 전체를 조회해 내려준 값을 쓴다. 상품이 없는
 * 서브카테고리는 현재 위치를 알 수 있도록 선택했을 때만 보여준다.
 * category가 없는 전체 상품 화면에서는 카테고리 목록으로 가는 링크를 대신 보여준다.
 */
const ProductFilters = ({
  data,
  category,
  availableCategories = [],
  subCategory,
  availableSubCategories,
  premiumFeatures,
  state,
  dispatch,
}: {
  data: Product[];
  category?: ProductCategory;
  availableCategories?: ProductCategory[];
  subCategory: SubCategory | "all";
  availableSubCategories: SubCategory[];
  premiumFeatures: PremiumFeature[];
  state: ProductFilterState;
  dispatch: Dispatch<ProductFilterAction>;
}) => {
  const router = useRouter();
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const { suggestions } = useSuggestProducts({
    data,
    keyword: state.keyword.trim(),
  });

  const prices = PRODUCT_PRICE_KEYS;
  const sortBy = PRODUCT_SORT_KEYS;
  const subCategories: readonly SubCategory[] = category
    ? SUB_CATEGORY_MAP[category]
    : [];
  const subCategoryOptions: Array<{
    value: SubCategory | "all";
    label: string;
  }> = [
    { value: "all", label: "전체" },
    ...subCategories
      .filter(
        (value) =>
          value === subCategory || availableSubCategories.includes(value),
      )
      .map((value) => ({ value, label: SUB_CATEGORY_LABELS[value] })),
  ];

  return (
    <div className="mb-8 space-y-4">
      <Command
        shouldFilter={false}
        className="relative max-w-md overflow-visible rounded-lg border shadow-md"
      >
        <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />

        <CommandInput
          value={state.keyword}
          placeholder="상품 검색..."
          onValueChange={(value) => {
            dispatch({ type: "CHANGE_KEYWORD", payload: value });
            dispatch({ type: "OPEN_SUGGESTIONS" });
          }}
        />

        <AutoCompleteList
          suggestions={suggestions}
          isOpen={state.isOpen}
          onSelect={(name) => {
            dispatch({ type: "CHANGE_KEYWORD", payload: name });
            dispatch({ type: "CLOSE_SUGGESTIONS" });
          }}
        />
      </Command>

      <TypographyMuted className="mt-1">
        원하는 스타일과 기준을 선택해보세요
      </TypographyMuted>

      <div className="flex flex-wrap gap-2">
        {category
          ? subCategoryOptions.map((option) => (
              <Button
                key={option.value}
                variant={subCategory === option.value ? "default" : "outline"}
                aria-pressed={subCategory === option.value}
                onClick={() =>
                  router.push(
                    option.value === "all"
                      ? ROUTES.products.byCategory(category)
                      : ROUTES.products.bySubCategory(category, option.value),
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

      <div className="flex gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="min-w-35 justify-between bg-transparent"
            >
              <span className="flex items-center gap-2">
                {PRODUCT_SORT_OPTIONS[state.sortBy]}
              </span>
              <ChevronDown className="h-4 w-4 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-40">
            <DropdownMenuRadioGroup
              onValueChange={(value) =>
                dispatch({
                  type: "SELECT_SORT_BY",
                  payload: value as ProductSortType,
                })
              }
            >
              {sortBy.map((value) => (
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
        <div className="border-border bg-muted/30 space-y-4 rounded-lg border p-4">
          <div className="space-y-2">
            <TypographySmall className="font-medium">가격대</TypographySmall>
            <div className="flex flex-wrap gap-2">
              {prices.map((value) => (
                <Badge
                  variant={state.price === value ? "default" : "outline"}
                  key={value}
                  onClick={() =>
                    dispatch({ type: "SELECT_PRICE", payload: value })
                  }
                  className="cursor-pointer"
                >
                  {PRODUCT_PRICE_OPTIONS[value]}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <TypographySmall className="font-medium">특별 옵션</TypographySmall>
            <div className="flex flex-wrap gap-2">
              {premiumFeatures.map((value) => (
                <Badge
                  variant={
                    state.premiumFeat.includes(value.id) ? "default" : "outline"
                  }
                  className="cursor-pointer"
                  key={value.id}
                  onClick={() =>
                    dispatch({
                      type: "SELECT_PREMIUM_FEAT",
                      payload: value.id,
                    })
                  }
                >
                  {value.label}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              className="cursor-pointer"
              variant="outline"
              size="sm"
              onClick={() =>
                dispatch({ type: "CLEAR_DETAIL_FILTER", payload: null })
              }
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
