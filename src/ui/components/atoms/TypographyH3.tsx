import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 서브 섹션 제목 (카드 내부, 목록 그룹 헤더 등)
 * - 크기: 2xl (24px) | 굵기: semibold
 * - 사용: <TypographyH3>그룹 이름</TypographyH3>
 */
function TypographyH3({ children, className }: TypographyProps) {
  return (
    <h3
      className={cn(
        "scroll-m-20 text-2xl font-semibold tracking-tight",
        className,
      )}
    >
      {children}
    </h3>
  );
}

export { TypographyH3 };
