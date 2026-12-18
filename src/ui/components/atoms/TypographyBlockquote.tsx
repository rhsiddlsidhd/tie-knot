import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 인용문 / 강조 문구 (후기, 노트, 주의사항 등)
 * - 왼쪽 보더 라인 + 이탤릭체 | 상단 margin 있음
 * - 사용: <TypographyBlockquote>인용 내용</TypographyBlockquote>
 */
function TypographyBlockquote({ children, className }: TypographyProps) {
  return (
    <blockquote className={cn("mt-6 border-l-2 pl-6 italic", className)}>
      {children}
    </blockquote>
  );
}

export { TypographyBlockquote };
