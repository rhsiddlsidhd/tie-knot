import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 페이지 최상위 제목 (Hero, 랜딩 타이틀 등)
 * - 크기: 4xl (36px) | 굵기: extrabold | 가운데 정렬
 * - 사용: <TypographyH1>서비스 소개 제목</TypographyH1>
 */
function TypographyH1({ children, className }: TypographyProps) {
  return (
    <h1
      className={cn(
        "scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance",
        className,
      )}
    >
      {children}
    </h1>
  );
}

export { TypographyH1 };
