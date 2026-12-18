"use client";

import { getProductCardData } from "@/domain/get-product-card-data";
import { TypographyH2 } from "@/ui/components/atoms/TypographyH2";
import { CarouselList } from "./CarouselList";
import { ProductCard } from "@/ui/components/molecules/ProductCard";
import type { Product } from "@/domain/product";
import { POPULAR_PRODUCTS_MIN_ITEMS } from "@/domain/product";

interface PopularProductsSectionProps {
  products: Product[];
}

const PopularProductsSection = ({ products }: PopularProductsSectionProps) => {
  if (products.length < POPULAR_PRODUCTS_MIN_ITEMS) return null;

  return (
    <section className="container mx-auto py-4">
      <TypographyH2
        id="popular-products-heading"
        className="mb-4 border-none text-xl font-bold"
      >
        인기 상품
      </TypographyH2>
      <CarouselList
        id="popular-products-heading"
        opts={{ align: "start", loop: false, dragFree: true }}
        className="w-[61.8%] sm:w-[38.2%] md:w-[23.6%]"
      >
        {products.map((product, index) => (
          <ProductCard
            key={product._id}
            product={getProductCardData(product)}
            rank={index + 1}
          />
        ))}
      </CarouselList>
    </section>
  );
};

export { PopularProductsSection };
