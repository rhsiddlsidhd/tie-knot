import type { Metadata } from "next";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { ProductSearch } from "./_components/ProductSearch";

const metadata: Metadata = { title: "상품 검색" };

export default function ProductSearchPage() {
  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto px-4 pt-8 pb-16">
        <div className="mx-auto max-w-7xl">
          <TypographyH1 className="mb-12 text-center text-4xl font-bold text-balance md:text-5xl">
            상품 검색
          </TypographyH1>
          <ProductSearch />
        </div>
      </div>
    </div>
  );
}

export { metadata };
