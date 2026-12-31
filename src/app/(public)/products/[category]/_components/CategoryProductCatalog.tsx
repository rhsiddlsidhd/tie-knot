import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ProductCatalog } from "../../_components/ProductCatalog";
import type { PublicProductListPage } from "@/domain/product";
import {
  PRODUCT_CATEGORY_LABELS,
  SUB_CATEGORY_LABELS,
  type ProductCategory,
  type SubCategory,
} from "@/domain/product-category";

/** 대분류 화면과 소분류 화면의 머리말과 상품 목록. subCategory가 없으면 대분류 전체다. */
const CategoryProductCatalog = ({
  firstPage,
  category,
  subCategory,
  availableSubCategories,
}: {
  firstPage: PublicProductListPage;
  category: ProductCategory;
  subCategory?: SubCategory;
  availableSubCategories: SubCategory[];
}) => {
  const label = subCategory
    ? SUB_CATEGORY_LABELS[subCategory]
    : PRODUCT_CATEGORY_LABELS[category];

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto px-4 pt-8 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <TypographyH1 className="mb-4 text-4xl font-bold text-balance md:text-5xl">
              {label}
            </TypographyH1>
            <TypographyMuted>
              당신의 스타일에 맞는 완벽한 {label} 상품을 찾아보세요
            </TypographyMuted>
          </div>
          <ProductCatalog
            firstPage={firstPage}
            category={category}
            availableSubCategories={availableSubCategories}
            initialSubCategory={subCategory ?? "all"}
          />
        </div>
      </div>
    </div>
  );
};

export { CategoryProductCatalog };
