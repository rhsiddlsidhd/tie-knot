import { cn } from "@/core/utils/cn";

interface TypographyProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * 섹션 제목 (카드, 모달, 페이지 내 구분선 포함)
 * - 크기: 3xl (30px) | 굵기: semibold | 하단 구분선 있음
 * - 사용: <TypographyH2>섹션 이름</TypographyH2>
 */
function TypographyH2({
  children,
  className,
  id,
}: TypographyProps & { id?: string }) {
  return (
    <h2
      id={id}
      className={cn(
        "scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export { TypographyH2 };
