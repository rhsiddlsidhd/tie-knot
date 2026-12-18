import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 비활성/보조 설명 텍스트 (placeholder, 힌트, 비어있는 상태 메시지)
 * - 크기: sm (14px) | 색상: muted (흐리게)
 * - 사용: <TypographyMuted>아직 등록된 항목이 없습니다</TypographyMuted>
 */
function TypographyMuted({ children, className }: TypographyProps) {
  return (
    <p className={cn("text-muted-foreground text-sm", className)}>{children}</p>
  );
}

export { TypographyMuted };
