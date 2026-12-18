import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 보조 텍스트 / 캡션 (날짜, 태그, 단위 등 작은 정보)
 * - 크기: sm (14px) | 줄 간격 없음 | 굵기: medium
 * - 사용: <TypographySmall>2024.01.01</TypographySmall>
 */
function TypographySmall({ children, className }: TypographyProps) {
  return (
    <small className={cn("text-sm leading-none font-medium", className)}>
      {children}
    </small>
  );
}

export { TypographySmall };
