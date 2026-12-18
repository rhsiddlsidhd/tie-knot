import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 리드 문구 (히어로 아래 부제목, 페이지 요약 설명)
 * - 크기: xl (20px) | 색상: muted (흐리게)
 * - 사용: <TypographyLead>페이지 한 줄 설명</TypographyLead>
 */
function TypographyLead({ children, className }: TypographyProps) {
  return (
    <p className={cn("text-muted-foreground text-xl", className)}>{children}</p>
  );
}

export { TypographyLead };
