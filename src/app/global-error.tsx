"use client";

import { isDevelopment } from "@/client/integrations/next/is-development";
import "./globals.css";
import { ErrorFallback } from "@/ui/components/organisms/ErrorFallback";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}

export default function GlobalError({
  error,
  unstable_retry,
}: GlobalErrorProps) {
  // 루트 레이아웃을 대체하지만 오류와 복구 동작을 화면에 직접 표시하므로 Toaster가 필요 없다.
  return (
    <html lang="en">
      <body>
        <ErrorFallback
          showDetails={isDevelopment()}
          error={error}
          retry={unstable_retry}
        />
      </body>
    </html>
  );
}
