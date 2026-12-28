"use client";

import { ProductCard } from "@/ui/components/molecules/ProductCard";

import type { ProductCardData } from "@/domain/get-product-card-data";
import { Button } from "@/ui/components/ui/button";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { TypographyP } from "@/ui/components/atoms/TypographyP";
import { PackageOpen, SearchX } from "lucide-react";

// 가장 넓은 화면(5열)의 첫 줄이다. 첫 화면에 보이는 이미지만 바로 받는다.
const EAGER_IMAGE_COUNT = 5;

interface ProductGridProps {
  data: ProductCardData[];
  onReset?: () => void;
}

const ProductGrid = ({ data, onReset }: ProductGridProps) => {
  if (data.length !== 0) {
    return (
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {data.map((item, index) => (
          <ProductCard
            key={item.id}
            product={item}
            loading={index < EAGER_IMAGE_COUNT ? "eager" : "lazy"}
          />
        ))}
      </section>
    );
  }

  // 카테고리 자체에 상품이 없는 것과, 필터 조건 때문에 결과가 0개인 것은 다른 상태다 —
  // 후자는 필터를 초기화하면 해결되므로 별도 안내+초기화 버튼을 보여준다.
  const isFilteredEmpty = Boolean(onReset);

  return (
    <div className="flex min-h-[400px] w-full flex-col items-center justify-center rounded-2xl border border-dashed py-20 text-center">
      <div className="bg-muted mb-6 flex h-20 w-20 items-center justify-center rounded-full">
        {isFilteredEmpty ? (
          <SearchX className="text-muted-foreground h-10 w-10 opacity-40" />
        ) : (
          <PackageOpen className="text-muted-foreground h-10 w-10 opacity-40" />
        )}
      </div>
      {isFilteredEmpty ? (
        <>
          <TypographyP className="text-foreground mb-2 text-xl font-semibold tracking-tight">
            조건에 맞는 상품이 없어요
          </TypographyP>
          <TypographyMuted className="mb-4 max-w-[280px] text-base leading-relaxed">
            다른 카테고리나 정렬 조건으로 <br />
            다시 검색해보세요.
          </TypographyMuted>
          <Button variant="outline" onClick={onReset}>
            필터 초기화
          </Button>
        </>
      ) : (
        <>
          <TypographyP className="text-foreground mb-2 text-xl font-semibold tracking-tight">
            상품을 준비 중에 있습니다
          </TypographyP>
          <TypographyMuted className="max-w-[280px] text-base leading-relaxed">
            보다 완성도 높은 디자인을 위해 <br />
            열심히 제작하고 있어요. 조금만 기다려주세요!
          </TypographyMuted>
        </>
      )}
    </div>
  );
};

export { ProductGrid };
