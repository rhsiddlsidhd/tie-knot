"use client";

import { isDevelopment } from "@/client/integrations/next/is-development";
import { usePathname } from "next/navigation";
import { ErrorFallback } from "@/ui/components/organisms/ErrorFallback";
import { ROUTES } from "@/domain/route";
interface ErrorProps {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}

export default function AdminError({ error, unstable_retry }: ErrorProps) {
  // 대시보드가 실패했을 때 대시보드로 돌려보내면 오류 화면을 벗어날 수 없다.
  const isDashboard = usePathname() === ROUTES.admin.dashboard;

  return (
    <ErrorFallback
      showDetails={isDevelopment()}
      error={error}
      retry={unstable_retry}
      title="관리자 페이지 오류"
      description={`시스템 관리 중 문제가 발생했습니다. ${
        isDashboard ? "주문 관리로 이동하거나" : "관리자 대시보드로 돌아가거나"
      } 다시 시도해 주세요.`}
      backPath={isDashboard ? ROUTES.admin.orders : ROUTES.admin.dashboard}
      backLabel={isDashboard ? "주문 관리로" : "관리자 대시보드로"}
    />
  );
}
