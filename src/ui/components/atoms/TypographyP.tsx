import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 일반 본문 텍스트 (설명, 내용 단락)
 * - 크기: base | 줄 간격 넓음 | 두 번째 단락부터 상단 margin 자동
 * - 사용: <TypographyP>본문 내용</TypographyP>
 */
function TypographyP({ children, className }: TypographyProps) {
  return (
    <p className={cn("leading-7 not-first:mt-6", className)}>{children}</p>
  );
}

export { TypographyP };
