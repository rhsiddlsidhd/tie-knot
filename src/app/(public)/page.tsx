export const revalidate = 600;

import { listNewProducts, listPopularProducts } from "@/server/data/product";
import { Banners } from "./_components/Banners";
import { LiveDemoSection } from "./_components/LiveDemoSection";
import { Products } from "./_components/Products";
import { SubCategories } from "./_components/SubCategories";
import { listActivePromotions } from "./_utils/list-active-promotions";

const Page = async () => {
  const [popularProducts, newProducts] = await Promise.all([
    listPopularProducts(),
    listNewProducts(),
  ]);

  return (
    <div className="flex flex-col">
      <h1 className="sr-only">웨딩 이커머스 Tie Knot</h1>
      <Banners promotions={listActivePromotions(new Date())} />
      <SubCategories />
      <Products title="인기 상품" products={popularProducts} isRanked />
      <Products title="신상품" products={newProducts} />
      <LiveDemoSection />
    </div>
  );
};

export default Page;
