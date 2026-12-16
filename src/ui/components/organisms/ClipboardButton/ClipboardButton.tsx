"use client";

import { type ComponentProps } from "react";
import { Copy, CheckCircle } from "lucide-react";
import type { buttonVariants } from "@/ui/components/ui/button";
import { Button } from "@/ui/components/ui/button";
import { cn } from "@/core/utils/cn";
import { type VariantProps } from "class-variance-authority";

/**
 * 클립보드 복사 버튼 UI (Organism)
 * 복사 상태(isCopied)와 복사 실행 함수(onCopy)를 외부로부터 주입받는 순수 컴포넌트입니다.
 */
type ClipboardButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    isCopied: boolean;
    onCopy: () => void;
  };

const ClipboardButton = ({
  isCopied,
  onCopy,
  className,
  ...props
}: ClipboardButtonProps) => {
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={onCopy}
        className={cn("cursor-pointer", className)}
        {...props}
      >
        {isCopied ? (
          <CheckCircle className="text-success h-4 w-4" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
        <span className="sr-only">Copy to clipboard</span>
      </Button>
      {/* 아이콘 변화를 볼 수 없는 사용자에게도 복사 완료를 알린다 */}
      <span role="status" className="sr-only">
        {isCopied && "복사되었습니다"}
      </span>
    </>
  );
};

export { ClipboardButton, type ClipboardButtonProps };
