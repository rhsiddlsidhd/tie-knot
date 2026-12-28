import type { ProductCardData } from "@/domain/get-product-card-data";
import { TypographyH2 } from "@/ui/components/atoms/TypographyH2";
import { ProductCard } from "@/ui/components/molecules/ProductCard";
import { CarouselItem } from "@/ui/components/ui/carousel";
import { CarouselList } from "./CarouselList";

// 화면 폭마다 2.3 · 3.3 · 4.3 · 5.3 · 6.3장이 보이게 한다.
const PRODUCT_CARD_BASIS =
  "basis-[43.5%] sm:basis-[30.3%] lg:basis-[23.3%] xl:basis-[18.9%] 2xl:basis-[15.9%]";

// 위 비율로 계산한 카드의 실제 폭이다. 비율을 바꾸면 함께 고친다.
const PRODUCT_CARD_IMAGE_SIZES =
  "(min-width: 768px) 232px, (min-width: 640px) 184px, 42vw";

interface ProductsProps {
  title: string;
  products: ProductCardData[];
  isRanked?: boolean;
}

const Products = ({ title, products, isRanked = false }: ProductsProps) => {
  if (products.length === 0) return null;

  return (
    <section className="container mx-auto px-4 py-4">
      <TypographyH2 className="mb-4 border-none text-xl font-bold">
        {title}
      </TypographyH2>
      <CarouselList label={title}>
        {products.map((product, index) => (
          <CarouselItem key={product.id} className={PRODUCT_CARD_BASIS}>
            <ProductCard
              product={product}
              sizes={PRODUCT_CARD_IMAGE_SIZES}
              {...(isRanked ? { rank: index + 1 } : {})}
            />
          </CarouselItem>
        ))}
      </CarouselList>
    </section>
  );
};

export { Products };
