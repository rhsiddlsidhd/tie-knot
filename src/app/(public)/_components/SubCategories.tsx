"use client";

import AutoScroll from "embla-carousel-auto-scroll";
import { motion } from "motion/react";
import { useState } from "react";
import { CarouselItem, type CarouselApi } from "@/ui/components/ui/carousel";
import { CarouselList } from "./CarouselList";
import { buildAllSubCategoryPairs } from "@/domain/navigation";
import { SUB_CATEGORY_LABELS } from "@/domain/product-category";
import Link from "next/link";
import { ROUTES } from "@/domain/route";
import { TypographySmall } from "@/ui/components/atoms/TypographySmall";

const SUB_CATEGORY_PAIRS = buildAllSubCategoryPairs();

// 한 프레임에 움직이는 px이다. Embla가 초당 60프레임으로 계산하므로 초당 약 30px이다.
const MARQUEE_SPEED = 0.75;

const LINK_VARIANTS = {
  rest: {
    backgroundColor: "var(--background)",
    color: "var(--foreground)",
  },
  hover: {
    backgroundColor: "var(--foreground)",
    color: "var(--background)",
  },
};

const MotionLink = motion.create(Link);

const SubCategories = () => {
  const [api, setApi] = useState<CarouselApi>();

  return (
    // 플러그인은 Tab을 누른 직후 10ms 안에 온 포커스에만 멈춰서, 브라우저가 바쁘면
    // 고른 링크가 계속 흘러간다. 포커스를 직접 받아 멈춘다. 포커스가 나가면
    // 플러그인이 다시 흐르게 한다.
    <section
      // 양 끝 글자가 뚝 잘리지 않게 흐린다. 키보드로 고른 링크는 왼쪽 끝에 놓이므로
      // 그때는 흐림을 푼다.
      className="container mx-auto py-4 has-focus-visible:[mask-image:none] motion-safe:[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)]"
      onFocus={() => api?.plugins().autoScroll.stop()}
    >
      <CarouselList
        label="카테고리 둘러보기"
        opts={{ loop: true }}
        setApi={setApi}
        plugins={[
          AutoScroll({
            speed: MARQUEE_SPEED,
            stopOnInteraction: false,
            stopOnMouseEnter: true,
            breakpoints: {
              "(prefers-reduced-motion: reduce)": { active: false },
            },
          }),
        ]}
      >
        {SUB_CATEGORY_PAIRS.map(({ category, subCategory }) => (
          <CarouselItem key={subCategory} className="basis-auto">
            <MotionLink
              variants={LINK_VARIANTS}
              initial="rest"
              animate="rest"
              whileHover="hover"
              transition={{ duration: 0.2 }}
              href={ROUTES.products.bySubCategory(category, subCategory)}
              className="border-border focus-visible:ring-ring flex min-h-11 items-center rounded-full border px-4 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
            >
              <TypographySmall className="whitespace-nowrap">
                {SUB_CATEGORY_LABELS[subCategory]}
              </TypographySmall>
            </MotionLink>
          </CarouselItem>
        ))}
      </CarouselList>
    </section>
  );
};

export { SubCategories };
