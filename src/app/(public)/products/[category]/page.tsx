export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ProductCatalog } from "../_components/ProductCatalog";
import {
  listPublicProducts,
  listAvailableSubCategories,
} from "@/server/data/product";
import {
  isProductCategory,
  PRODUCT_CATEGORY_LABELS,
  SUB_CATEGORY_MAP,
} from "@/domain/product-category";
import { notFound, redirect } from "next/navigation";
import { ROUTES } from "@/domain/route";
import { resolveInitialSubCategory } from "./_utils/resolveInitialSubCategory";

const generateMetadata = async ({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> => {
  const { category } = await params;

  // 유효하지 않은 세그먼트의 404는 page가 처리한다.
  if (!isProductCategory(category)) return {};

  const label = PRODUCT_CATEGORY_LABELS[category];

  return {
    title: label,
    description: `${label} 카테고리의 웨딩 상품을 Tie Knot에서 만나보세요.`,
  };
};

export default async function ProductsPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ subCategory?: string | string[] }>;
}) {
  const { category } = await params;

  // 세그먼트 값이 유효한 ProductCategory가 아니면 404
  if (!isProductCategory(category)) {
    notFound();
  }

  const { subCategory: querySubCategory } = await searchParams;
  const initialSubCategory = resolveInitialSubCategory(
    querySubCategory,
    SUB_CATEGORY_MAP[category],
  );

  // 쿼리가 이 카테고리의 서브카테고리가 아니면 URL과 화면 상태가 어긋난다
  // (`?subCategory=unknown`인데 필터는 "전체") — 쿼리를 떼서 둘을 맞춘다. 상품이 없는
  // 서브카테고리는 이동시키지 않고 목록 자리에서 안내한다.
  if (querySubCategory !== undefined && initialSubCategory === "all") {
    redirect(ROUTES.products.byCategory(category));
  }

  // 공개 상품이 있는 서브카테고리는 첫 페이지에 로드된 상품이 아니라 카테고리 전체를
  // 기준으로 조회한다(더보기로 아직 안 불러온 서브카테고리도 탭에는 항상 보여야 한다).
  const [availablePairs, firstPage] = await Promise.all([
    listAvailableSubCategories(category),
    listPublicProducts({
      category,
      ...(initialSubCategory === "all"
        ? {}
        : { subCategory: initialSubCategory }),
    }),
  ]);
  const availableSubCategories = availablePairs.map(
    ({ subCategory }) => subCategory,
  );

  const currentCategoryLabel = PRODUCT_CATEGORY_LABELS[category];

  return (
    <main className="bg-background min-h-screen">
      <div className="container mx-auto px-4 pt-24 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <TypographyH1 className="mb-4 text-4xl font-bold text-balance md:text-5xl">
              {currentCategoryLabel}
            </TypographyH1>
            <TypographyMuted>
              당신의 스타일에 맞는 완벽한 {currentCategoryLabel} 상품을
              찾아보세요
            </TypographyMuted>
          </div>
          <ProductCatalog
            firstPage={firstPage}
            category={category}
            availableSubCategories={availableSubCategories}
            initialSubCategory={initialSubCategory}
          />
        </div>
      </div>
    </main>
  );
}

export { generateMetadata };
