export const revalidate = 600;

import { LiveDemoSection } from "./_components/LiveDemoSection";
import { SubCategoryNavigationSection } from "./_components/SubCategoryNavigationSection";
import { PopularProductsSection } from "./_components/PopularProductsSection";
import { POPULAR_PRODUCTS_LIMIT, type Product } from "@/domain/product";
import type { AvailableSubCategory } from "@/domain/product-category";
import {
  listAvailableSubCategories,
  listPopularProducts,
} from "@/server/data/product";
import { Banners } from "./_components/Banners";

const Page = async () => {
  // 카테고리 둘러보기는 헤더 nav와 같은 조회를 쓴다 — 공개 상품이 없는
  // 서브카테고리 링크는 클릭해도 전체 목록으로 되돌아가 죽은 링크가 된다.
  const availableSubCategories = await listAvailableSubCategories().catch(
    (): AvailableSubCategory[] | null => null,
  );
  // const popularProducts = await listPopularProducts(
  //   POPULAR_PRODUCTS_LIMIT,
  // ).catch(() => [] as Product[]);

  return (
    <div className="flex flex-col">
      {/* <PromotionHero /> */}
      <Banners />
      <SubCategoryNavigationSection
        availableSubCategories={availableSubCategories}
      />

      {/* <PopularProductsSection products={popularProducts} /> */}

      <LiveDemoSection />
    </div>
  );
};

export default Page;
