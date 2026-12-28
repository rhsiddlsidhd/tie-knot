import { PackageOpen } from "lucide-react";
import Link from "next/link";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/ui/components/ui/empty";
import {
  PRODUCT_CATEGORY_LABELS,
  SUB_CATEGORY_LABELS,
  type ProductCategory,
  type SubCategory,
} from "@/domain/product-category";
import { ROUTES } from "@/domain/route";

interface ProductCatalogEmptyStateProps {
  category: ProductCategory;
  subCategory: SubCategory | "all";
  hasCategoryProducts: boolean;
}

const ProductCatalogEmptyState = ({
  category,
  subCategory,
  hasCategoryProducts,
}: ProductCatalogEmptyStateProps) => {
  const categoryLabel = PRODUCT_CATEGORY_LABELS[category];
  const label =
    subCategory === "all" ? categoryLabel : SUB_CATEGORY_LABELS[subCategory];
  // 카테고리 전체에도 상품이 없으면 또 빈 화면이 나오므로 전체 상품으로 보낸다.
  const link = hasCategoryProducts
    ? {
        href: ROUTES.products.byCategory(category),
        label: `${categoryLabel} 전체 보기`,
      }
    : { href: ROUTES.products.root, label: "전체 상품 보기" };

  return (
    <Empty className="min-h-[400px] w-full rounded-2xl border border-dashed">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="size-20 rounded-full">
          <PackageOpen className="text-muted-foreground size-10 opacity-40" />
        </EmptyMedia>
        <EmptyTitle className="text-xl">{`${label} 상품이 아직 없어요`}</EmptyTitle>
        <EmptyDescription className="text-base leading-relaxed">
          다른 상품을 먼저 둘러보세요.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link
          href={link.href}
          className="text-primary text-sm font-medium underline-offset-4 hover:underline"
        >
          {link.label}
        </Link>
      </EmptyContent>
    </Empty>
  );
};

export { ProductCatalogEmptyState };
