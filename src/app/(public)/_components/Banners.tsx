"use client";
import Autoplay from "embla-carousel-autoplay";
import { AppImage } from "@/ui/components/atoms/AppImage";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { CarouselItem, type CarouselApi } from "@/ui/components/ui/carousel";
import {
  PROMOTIONS,
  type Promotion,
  type PromotionContent,
} from "../_constants/promotions";
import { CarouselList } from "./carousel-list";
import { Button } from "@/ui/components/ui/button";
import Link from "next/link";
import { useCarouselSelectedIndex } from "../_hooks/useCarouselSelectedIndex";
import { useState } from "react";
import { cn } from "@/lib/cn";

interface BannerProps extends PromotionContent {
  id: Promotion["id"];
  index: number;
}

interface BulletProps extends BannerProps {
  selectedIndex: number;
  onSelect: () => void;
}

const PROMOTION_IMAGE_PATH = "/assets/images/promotions";
const AUTOPLAY_INTERVAL_MS = 5000;

const Bullet = (props: BulletProps) => {
  return (
    <button
      key={props.id}
      type="button"
      aria-label={`${props.label} 보기`}
      aria-current={props.selectedIndex === props.index}
      onClick={props.onSelect}
      className="pointer-events-auto flex h-6 min-w-6 items-center justify-center"
    >
      <span
        className={cn(
          "h-1.5 rounded-full transition-all",
          props.selectedIndex === props.index
            ? "bg-primary w-4"
            : "bg-secondary-foreground/30 w-1.5",
        )}
      />
    </button>
  );
};

const Banner = (props: BannerProps) => {
  return (
    <CarouselItem key={props.id}>
      <div className="mx-auto grid h-full max-w-7xl md:grid-cols-5">
        <div className="relative aspect-3/2 sm:aspect-2/1 md:order-last md:col-span-3 md:aspect-auto md:min-h-80 lg:min-h-104 xl:min-h-128">
          <AppImage
            src={`${PROMOTION_IMAGE_PATH}/${props.image}`}
            alt=""
            loading={props.index === 0 ? "eager" : "lazy"}
            sizes="(min-width: 1280px) 768px, (min-width: 768px) 60vw, 100vw"
          />
        </div>

        <div className="flex flex-col items-start gap-4 px-6 pt-6 pb-16 md:col-span-2 md:justify-center md:px-10 md:pt-10">
          <span className="bg-primary text-primary-foreground rounded-full px-3 py-1 text-xs font-bold tracking-wide">
            {props.badge}
          </span>

          <TypographyH1 className="text-left [font-family:var(--font-NotoSerif)] text-2xl leading-snug font-bold break-keep whitespace-pre-line lg:text-3xl">
            {props.title}
          </TypographyH1>

          <p className="text-secondary-foreground/80 text-sm leading-relaxed break-keep whitespace-pre-line lg:text-base">
            {props.description}
          </p>

          <Button asChild>
            <Link href={props.cta.href}>{props.cta.label}</Link>
          </Button>
        </div>
      </div>
    </CarouselItem>
  );
};

const isActivePromotion = (promotion: Promotion, now: Date): boolean =>
  promotion.endsAt === null || now < promotion.endsAt;

const Banners = () => {
  const [api, setApi] = useState<CarouselApi>();
  const selectedIndex = useCarouselSelectedIndex(api);
  const now = new Date();
  const activedPromotions: Promotion[] = PROMOTIONS.filter((item) =>
    isActivePromotion(item, now),
  );
  return (
    <section className="bg-secondary text-secondary-foreground relative overflow-hidden">
      <CarouselList
        label="프로모션"
        opts={{ loop: true, dragFree: false }}
        setApi={setApi}
        plugins={[
          Autoplay({
            delay: AUTOPLAY_INTERVAL_MS,
            stopOnInteraction: false,
            stopOnMouseEnter: true,
          }),
        ]}
      >
        {activedPromotions.map((promotion, index) => {
          return (
            <Banner
              key={promotion.id}
              id={promotion.id}
              index={index}
              {...promotion.content}
            />
          );
        })}
      </CarouselList>
      {activedPromotions.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4">
          <div className="mx-auto flex max-w-7xl -translate-x-1 px-6 md:px-10">
            {activedPromotions.map((promotion, index) => (
              <Bullet
                key={promotion.id}
                id={promotion.id}
                index={index}
                selectedIndex={selectedIndex}
                onSelect={() => {
                  api?.scrollTo(index);
                  api?.plugins().autoplay.reset();
                }}
                {...promotion.content}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export { Banners };
