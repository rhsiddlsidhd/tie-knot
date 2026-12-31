import type { NextConfig } from "next";
import {
  PRODUCT_CATEGORIES,
  SUB_CATEGORY_MAP,
} from "./src/domain/product-category";

module.exports = () => {
  /**
   * @type {import('next').NextConfig}
   */
  const nextConfig: NextConfig = {
    // 웹훅도 결제 SDK와 같은 공개 상점 ID를 검증한다.
    env: {
      PORTONE_WEBHOOK_STORE_ID: process.env.NEXT_PUBLIC_PORTONE_STORE_ID ?? "",
    },
    async redirects() {
      return [
        // 대시보드를 /admin으로 옮기기 전의 주소다. 기존 북마크를 위해 남긴다.
        {
          source: "/admin/dashboard",
          destination: "/admin",
          permanent: false,
        },
        // 카테고리와 서브카테고리 값을 바꾸기 전의 주소다. 공유한 링크와 북마크를 위해 남긴다.
        // 값이 정확히 일치할 때만 옮기고, 서브카테고리 규칙을 카테고리 규칙보다 먼저 둔다.
        {
          source: "/products/mobile-invitation",
          has: [{ type: "query", key: "subCategory", value: "wedding" }],
          destination: "/products/invitation/sub/mobile-wedding-invitation",
          permanent: false,
        },
        {
          source: "/products/mobile-invitation/:path*",
          destination: "/products/invitation/:path*",
          permanent: false,
        },
        {
          source: "/products/guestbook",
          has: [{ type: "query", key: "subCategory", value: "book" }],
          destination: "/products/guestbook/sub/paper-guestbook",
          permanent: false,
        },
        {
          source: "/products/ceremony",
          has: [{ type: "query", key: "subCategory", value: "envelope-set" }],
          destination: "/products/ceremony/sub/reception-supplies",
          permanent: false,
        },
        {
          source: "/products/ceremony",
          has: [{ type: "query", key: "subCategory", value: "vow-book" }],
          destination: "/products/ceremony/sub/document-case",
          permanent: false,
        },
        // 서브카테고리를 쿼리로 가리키던 주소다. 그 카테고리의 값일 때만 옮긴다.
        ...PRODUCT_CATEGORIES.map((category) => ({
          source: `/products/${category}`,
          has: [
            {
              type: "query" as const,
              key: "subCategory",
              value: `(?<subCategory>${SUB_CATEGORY_MAP[category].join("|")})`,
            },
          ],
          destination: `/products/${category}/sub/:subCategory`,
          permanent: false,
        })),
        // 상품 검색을 /products 아래로 옮기기 전의 주소다. 공유한 링크와 북마크를 위해 남긴다.
        {
          source: "/search",
          destination: "/products/search",
          permanent: false,
        },
        // 결제 결과 화면을 /payment 아래로 옮기기 전의 주소다. 배포 전에 결제를 시작한 사람이 이 주소로
        // 돌아오므로 남긴다. paymentId는 Next.js가 도착 주소에 그대로 넘긴다.
        {
          source: "/payment-result",
          destination: "/payment/result",
          permanent: false,
        },
        // 청첩장 편집과 미리보기를 주문 주소에서 분리하기 전의 주소다. 기존 북마크를 위해 남긴다.
        {
          source: "/my-orders/:orderId/mobile-invitation/:path*",
          destination: "/my-invitations/:orderId/:path*",
          permanent: false,
        },
        // 청첩장만 모은 목록 화면은 없으므로 주문 목록으로 보낸다.
        {
          source: "/my-invitations",
          destination: "/my-orders",
          permanent: false,
        },
        // 발행된 초대장을 /invitations로 옮기기 전의 주소다. 하객이 이미 받은 링크라 기한 없이 남긴다.
        // 샘플(/preview/sample)은 옮기지 않는다.
        {
          source: "/preview/:publicKey((?!sample$)[^/]+)",
          destination: "/invitations/:publicKey",
          permanent: false,
        },
      ];
    },
  };

  return nextConfig;
};
