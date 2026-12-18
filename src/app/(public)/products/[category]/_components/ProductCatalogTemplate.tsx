import type { PublicProductListPage } from "@/core/domain/product";
import type {
  ProductCategory,
  SubCategory,
} from "@/core/domain/product-category";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

import { ProductCatalogSection } from "./ProductCatalogSection";

interface ProductCatalogTemplateProps {
  firstPage: PublicProductListPage;
  category: ProductCategory;
  categoryLabel: string;
  availableSubCategories: SubCategory[];
  initialSubCategory: SubCategory | "all";
}

const ProductCatalogTemplate = ({
  firstPage,
  category,
  categoryLabel,
  availableSubCategories,
  initialSubCategory,
}: ProductCatalogTemplateProps) => (
  <main className="bg-background min-h-screen">
    <div className="container mx-auto px-4 pt-24 pb-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 text-center">
          <TypographyH1 className="mb-4 text-4xl font-bold text-balance md:text-5xl">
            {categoryLabel}
          </TypographyH1>
          <TypographyMuted>
            당신의 스타일에 맞는 완벽한 {categoryLabel} 상품을 찾아보세요
          </TypographyMuted>
        </div>
        <ProductCatalogSection
          firstPage={firstPage}
          category={category}
          availableSubCategories={availableSubCategories}
          initialSubCategory={initialSubCategory}
        />
      </div>
    </div>
  </main>
);

export { ProductCatalogTemplate };
