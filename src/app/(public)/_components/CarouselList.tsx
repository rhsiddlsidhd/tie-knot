"use client";

import type { ReactNode } from "react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";

import {
  Carousel,
  CarouselContent,
  type CarouselProps,
} from "@/ui/components/ui/carousel";

interface CarouselListProps extends CarouselProps {
  label: string;
  children: ReactNode;
}

const CarouselList = ({
  label,
  children,
  plugins = [],
  opts,
  ...carouselProps
}: CarouselListProps) => {
  return (
    <Carousel
      aria-label={label}
      opts={{ align: "start", dragFree: true, ...opts }}
      plugins={[WheelGesturesPlugin(), ...plugins]}
      {...carouselProps}
    >
      <CarouselContent className="touch-pan-y touch-pinch-zoom">
        {children}
      </CarouselContent>
    </Carousel>
  );
};

export { CarouselList };
