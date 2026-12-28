import { INVITATION_CATEGORY } from "@/domain/product-category";
import { ROUTES } from "@/domain/route";

interface PromotionContent {
  label: string;
  title: string;
  description: string;
  badge: string;
  image: string;
  cta: {
    label: string;
    href: string;
  };
}

interface Promotion {
  id: string;
  endsAt: Date | null;
  content: PromotionContent;
}

const PROMOTIONS: Promotion[] = [
  {
    id: "brand-intro",
    endsAt: new Date("2027-12-25"),
    content: {
      label: "Tie Knot",
      title: "결혼 준비의 시작,\n웨딩 이커머스 Tie Knot",
      description:
        "모바일 청첩장부터 결혼 준비에 필요한 상품까지,\n하나의 플랫폼에서 준비하세요.",
      badge: "Welcome",
      image: "brand-intro.webp",
      cta: {
        label: "둘러보기",
        href: ROUTES.products.byCategory(INVITATION_CATEGORY),
      },
    },
  },
  {
    id: "launch-discount",
    endsAt: new Date("2027-12-25"),
    content: {
      label: "오픈 기념 할인",
      title: "오픈 기념\n모바일 청첩장 전 상품 90% 할인",
      description:
        "지금 시작하는 첫 커플에게 드리는\n특별한 오픈 이벤트입니다.",
      badge: "90% OFF",
      image: "launch-discount.webp",
      cta: {
        label: "지금 할인받기",
        href: `${ROUTES["preview"]["sample"]}`,
      },
    },
  },
  {
    id: "trust-review",
    endsAt: new Date("2027-12-25"),
    content: {
      label: "실사용 후기",
      title: "청첩장부터 웨딩소품까지\n먼저 써본 예비부부의 후기",
      description:
        "결혼 준비에 필요한 모든 상품,\n실제 사용 후기로 미리 확인해보세요.",
      badge: "Real Review",
      image: "trust-review.webp",
      cta: {
        label: "후기 보러가기",
        href: ROUTES.products.detail("ceremony", "6a8e867d49e0aeec08cf005e"),
      },
    },
  },
];

export { PROMOTIONS, type Promotion, type PromotionContent };
