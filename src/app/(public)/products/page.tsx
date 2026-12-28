export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ProductCatalog } from "./_components/ProductCatalog";
import {
  listPublicProducts,
  listAvailableSubCategories,
} from "@/server/data/product";

const metadata: Metadata = {
  title: "전체 상품",
  description: "Tie Knot의 모든 웨딩 상품을 만나보세요.",
};

export default async function AllProductsPage() {
  const [availableSubCategories, firstPage] = await Promise.all([
    listAvailableSubCategories(),
    listPublicProducts({}),
  ]);

  // 공개 상품이 있는 카테고리만 버튼으로 보여준다.
  const availableCategories = [
    ...new Set(availableSubCategories.map(({ category }) => category)),
  ];

  return (
    <main className="bg-background min-h-screen">
      <div className="container mx-auto px-4 pt-24 pb-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <TypographyH1 className="mb-4 text-4xl font-bold text-balance md:text-5xl">
              전체 상품
            </TypographyH1>
            <TypographyMuted>
              당신의 스타일에 맞는 완벽한 웨딩 상품을 찾아보세요
            </TypographyMuted>
          </div>
          <ProductCatalog
            firstPage={firstPage}
            availableCategories={availableCategories}
          />
        </div>
      </div>
    </main>
  );
}

export { metadata };
