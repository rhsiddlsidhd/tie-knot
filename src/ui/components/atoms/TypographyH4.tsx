import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 소제목 / 항목 레이블 (폼 섹션, 리스트 아이템 타이틀 등)
 * - 크기: xl (20px) | 굵기: semibold
 * - 사용: <TypographyH4>항목 이름</TypographyH4>
 */
function TypographyH4({ children, className }: TypographyProps) {
  return (
    <h4
      className={cn(
        "scroll-m-20 text-xl font-semibold tracking-tight",
        className,
      )}
    >
      {children}
    </h4>
  );
}

export { TypographyH4 };
