import type { NextConfig } from "next";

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
      ];
    },
  };

  return nextConfig;
};
