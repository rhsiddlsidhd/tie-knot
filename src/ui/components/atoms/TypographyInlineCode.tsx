import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 인라인 코드 스니펫 (문장 안에 삽입되는 코드)
 * - 배경색 있는 rounded 박스 | monospace | text-sm
 * - 사용: <TypographyInlineCode>npm install</TypographyInlineCode>
 */
function TypographyInlineCode({ children, className }: TypographyProps) {
  return (
    <code
      className={cn(
        "bg-muted relative rounded px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold",
        className,
      )}
    >
      {children}
    </code>
  );
}

export { TypographyInlineCode };
