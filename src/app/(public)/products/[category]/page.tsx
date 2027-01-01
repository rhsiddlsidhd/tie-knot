import type { Metadata } from "next";
import { CategoryProductCatalog } from "./_components/CategoryProductCatalog";
import {
  listAvailableSubCategories,
  listPublicProducts,
} from "@/server/data/product";
import {
  isProductCategory,
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
} from "@/domain/product-category";
import { notFound } from "next/navigation";

export const revalidate = 600;

const generateStaticParams = () =>
  PRODUCT_CATEGORIES.map((category) => ({ category }));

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
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  // 세그먼트 값이 유효한 ProductCategory가 아니면 404
  if (!isProductCategory(category)) {
    notFound();
  }

  const [availablePairs, productList] = await Promise.all([
    listAvailableSubCategories(category),
    listPublicProducts({ category }),
  ]);

  return (
    <CategoryProductCatalog
      initialList={productList}
      category={category}
      availableSubCategories={availablePairs.map((pair) => pair.subCategory)}
    />
  );
}

export { generateMetadata, generateStaticParams };
