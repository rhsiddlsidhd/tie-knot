import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 강조된 일반 텍스트 (카드 제목, 메뉴 항목 등)
 * - 크기: lg (18px) | 굵기: semibold
 * - 사용: <TypographyLarge>강조할 항목</TypographyLarge>
 */
function TypographyLarge({ children, className }: TypographyProps) {
  return (
    <div className={cn("text-lg font-semibold", className)}>{children}</div>
  );
}

export { TypographyLarge };
