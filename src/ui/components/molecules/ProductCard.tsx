import { Sparkles } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/domain/route";
import type { ProductCardData } from "@/domain/get-product-card-data";
import { Badge } from "@/ui/components/ui/badge";
import { CardAction, CardFooter, CardHeader } from "@/ui/components/ui/card";
import { TypographyH3 } from "@/ui/components/atoms/TypographyH3";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { PortraitImageCard } from "@/ui/components/molecules/PortraitImageCard";

// 기본값은 ProductGrid의 열 수(2·3·4·5열)에 맞춘다. 카드 폭이 다른 곳은 sizes를 넘긴다.
const PRODUCT_GRID_IMAGE_SIZES =
  "(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

const ProductCard = ({
  product,
  rank,
  sizes = PRODUCT_GRID_IMAGE_SIZES,
  loading = "lazy",
}: {
  product: ProductCardData;
  rank?: number;
  sizes?: string;
  loading?: "eager" | "lazy";
}) => {
  const { discountLabel, originalPriceLabel } = product;

  return (
    <Link href={ROUTES.products.detail(product.category, product.id)}>
      <article className="cursor-pointer">
        <PortraitImageCard
          src={product.thumbnail}
          alt={`${product.title} 썸네일`}
          sizes={sizes}
          loading={loading}
          zoomOnHover
          className="bg-muted rounded-2xl"
        >
          {/* 글자가 놓이는 아래 40%는 밝은 사진에서도 읽히도록 진하게 유지한다 */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/60 via-40% to-transparent to-75%" />

          {/* Top badges */}
          <CardHeader className="absolute top-2 right-2 left-2 gap-0 px-0 sm:top-3 sm:right-3 sm:left-3">
            <div className="flex flex-col gap-1 sm:gap-1.5">
              {typeof rank === "number" && (
                <Badge className="bg-foreground/85 border-transparent shadow-sm backdrop-blur-sm">
                  <TypographyMuted className="text-background text-[9px] font-bold sm:text-[10px]">
                    <span aria-hidden="true">{rank}</span>
                    <span className="sr-only">인기 {rank}위</span>
                  </TypographyMuted>
                </Badge>
              )}
              {product.isPremium && (
                <Badge className="bg-primary border-transparent tracking-widest uppercase shadow-sm backdrop-blur-sm">
                  <Sparkles className="text-primary-foreground h-2.5 w-2.5" />
                  <TypographyMuted className="text-primary-foreground text-[9px] font-bold sm:text-[10px]">
                    Premium
                  </TypographyMuted>
                </Badge>
              )}
              {product.isFeatured && (
                <Badge className="bg-accent border-transparent tracking-widest uppercase backdrop-blur-sm">
                  <TypographyMuted className="text-accent-foreground text-[9px] font-bold sm:text-[10px]">
                    추천
                  </TypographyMuted>
                </Badge>
              )}
            </div>
            {discountLabel && (
              <CardAction>
                <Badge className="bg-destructive border-transparent tracking-wide shadow-sm backdrop-blur-sm">
                  <TypographyMuted className="text-destructive-foreground text-[9px] font-bold sm:text-[10px]">
                    {discountLabel}
                  </TypographyMuted>
                </Badge>
              </CardAction>
            )}
          </CardHeader>

          {/* Bottom info — always visible. 카드가 작아지는 브레이크포인트에 맞춰 텍스트/여백도 같이 줄어든다 */}
          <CardFooter className="absolute inset-x-0 bottom-0 flex-col items-stretch px-2.5 py-2.5 transition-transform duration-500 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] sm:px-4 sm:py-4">
            <p className="mb-0.5 text-[11px] font-semibold text-white/90 sm:mb-1">
              {product.subCategoryLabel}
            </p>
            <TypographyH3 className="line-clamp-2 text-[13px] leading-snug font-semibold [overflow-wrap:anywhere] break-keep text-white sm:text-sm">
              {product.title}
            </TypographyH3>
            <div className="mt-1 flex w-full items-end justify-between sm:mt-2">
              <div className="flex flex-col">
                {originalPriceLabel && (
                  <span className="text-[11px] text-white/80 line-through">
                    {originalPriceLabel}
                  </span>
                )}
                <span className="text-sm font-bold text-white sm:text-base">
                  {product.priceLabel}
                </span>
              </div>
              <span className="text-[11px] text-white/80">
                좋아요 {product.likeCount}
              </span>
            </div>
          </CardFooter>
        </PortraitImageCard>
      </article>
    </Link>
  );
};

export { ProductCard };
