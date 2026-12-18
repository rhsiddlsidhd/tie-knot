import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 섹션 상단 카테고리 라벨 (섹션 제목 위에 붙는 eyebrow 라벨)
 * - 크기: xs (12px) | 굵기: bold | 자간: widest
 * - 사용: <TypographyEyebrow>GALLERY</TypographyEyebrow>
 */
function TypographyEyebrow({ children, className }: TypographyProps) {
  return (
    <p className={cn("text-xs font-bold tracking-widest", className)}>
      {children}
    </p>
  );
}

export { TypographyEyebrow };
