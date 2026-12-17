import type { NextConfig } from "next";

module.exports = () => {
  /**
   * @type {import('next').NextConfig}
   */
  const nextConfig: NextConfig = {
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
