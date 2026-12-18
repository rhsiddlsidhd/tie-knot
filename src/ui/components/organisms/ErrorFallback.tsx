"use client";

import { Button } from "@/ui/components/ui/button";
import { Card } from "@/ui/components/ui/card";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { LinkButton } from "@/ui/components/molecules/LinkButton";

import { AlertCircle, ArrowLeft, RotateCcw } from "lucide-react";
import React from "react";

interface ErrorFallbackProps {
  error: Error & { digest?: string };
  retry: () => void;
  showDetails?: boolean;
  title?: string;
  description?: string;
  backPath?: string;
  backLabel?: string;
}

const ErrorFallback = ({
  error,
  retry,
  showDetails = false,
  title = "오류가 발생했습니다",
  description = "요청을 처리하는 중 문제가 발생했습니다.",
  backPath = "/",
  backLabel = "홈으로 돌아가기",
}: ErrorFallbackProps) => {
  return (
    <div className="flex h-screen items-center justify-center p-4">
      <Card className="border-destructive/20 w-full max-w-lg shadow-lg">
        <div className="space-y-6 p-8">
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="bg-destructive/10 rounded-full p-4">
              <AlertCircle className="text-destructive h-10 w-10" />
            </div>

            <div className="space-y-2">
              <TypographyH1 className="text-foreground text-3xl font-bold">
                {title}
              </TypographyH1>
              <TypographyMuted className="text-sm">
                {description}
              </TypographyMuted>
            </div>
          </div>

          {showDetails && (
            <div className="space-y-2">
              <p className="text-destructive text-xs font-semibold">
                Development Error Details:
              </p>
              <div className="bg-destructive/10 rounded-md p-4">
                <p className="text-destructive font-mono text-xs break-all whitespace-pre-wrap">
                  {error.message || "No error message provided"}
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
            <Button
              onClick={retry}
              variant="default"
              size="lg"
              className="w-full"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              다시 시도
            </Button>
            <LinkButton
              variant="outline"
              size="lg"
              className="w-full"
              href={backPath}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {backLabel}
            </LinkButton>
          </div>
        </div>
      </Card>
    </div>
  );
};

export { ErrorFallback };
