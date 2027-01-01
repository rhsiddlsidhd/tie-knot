import type { Metadata } from "next";
import { CategoryProductCatalog } from "../../_components/CategoryProductCatalog";
import {
  listAvailableSubCategories,
  listPublicProducts,
} from "@/server/data/product";
import {
  isProductCategory,
  isSubCategoryOf,
  PRODUCT_CATEGORIES,
  SUB_CATEGORY_LABELS,
  SUB_CATEGORY_MAP,
} from "@/domain/product-category";
import { notFound } from "next/navigation";

export const revalidate = 600;

const generateStaticParams = () =>
  PRODUCT_CATEGORIES.flatMap((category) =>
    SUB_CATEGORY_MAP[category].map((subCategory) => ({
      category,
      subCategory,
    })),
  );

const generateMetadata = async ({
  params,
}: {
  params: Promise<{ category: string; subCategory: string }>;
}): Promise<Metadata> => {
  const { category, subCategory } = await params;

  // 유효하지 않은 세그먼트의 404는 page가 처리한다.
  if (!isProductCategory(category) || !isSubCategoryOf(category, subCategory)) {
    return {};
  }

  const label = SUB_CATEGORY_LABELS[subCategory];

  return {
    title: label,
    description: `${label} 카테고리의 웨딩 상품을 Tie Knot에서 만나보세요.`,
  };
};

export default async function SubCategoryProductsPage({
  params,
}: {
  params: Promise<{ category: string; subCategory: string }>;
}) {
  const { category, subCategory } = await params;

  // 카테고리와 서브카테고리의 짝이 맞지 않으면 404
  if (!isProductCategory(category) || !isSubCategoryOf(category, subCategory)) {
    notFound();
  }

  // 선택한 서브카테고리에 상품이 없을 때 카테고리의 다른 상품으로 안내할 수 있는지
  // 알아야 하므로, 공개 상품이 있는 서브카테고리를 카테고리 전체에서 조회한다.
  const [availablePairs, productList] = await Promise.all([
    listAvailableSubCategories(category),
    listPublicProducts({ category, subCategory }),
  ]);

  return (
    <CategoryProductCatalog
      initialList={productList}
      category={category}
      subCategory={subCategory}
      availableSubCategories={availablePairs.map((pair) => pair.subCategory)}
    />
  );
}

export { generateMetadata, generateStaticParams };
