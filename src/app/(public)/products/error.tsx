"use client";

import { isDevelopment } from "@/client/integrations/next/is-development";
import { Button } from "@/ui/components/ui/button";
import { Card } from "@/ui/components/ui/card";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";

import { AlertCircle, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ROUTES } from "@/domain/route";

interface ErrorProps {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}

export default function ProductError({ error, unstable_retry }: ErrorProps) {
  const router = useRouter();

  useEffect(() => {
    console.error("Admin error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <div className="space-y-6 p-8">
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="bg-destructive/10 rounded-full p-4">
              <AlertCircle className="text-destructive h-10 w-10" />
            </div>

            <div className="space-y-2">
              <TypographyH1 className="text-left text-3xl font-bold">
                상품 페이지 오류
              </TypographyH1>
              <TypographyMuted>
                요청을 처리하는 중 문제가 발생했습니다.
              </TypographyMuted>
            </div>
          </div>

          {isDevelopment() && (
            <div className="space-y-2">
              <p className="text-destructive text-xs font-semibold">
                Development Error Details:
              </p>
              <div className="bg-destructive/10 rounded-md p-4">
                <p className="text-destructive font-mono text-xs break-all whitespace-pre-wrap">
                  {error.message}
                </p>
                {error.digest && (
                  <p className="text-destructive mt-2 text-xs">
                    Error ID: {error.digest}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <Button onClick={unstable_retry} variant="default" size="lg">
              다시 시도
            </Button>
            <Button
              onClick={() => router.push(ROUTES.home)}
              variant="outline"
              size="lg"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              홈으로 돌아가기
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
