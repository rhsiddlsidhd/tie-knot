"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";
import { Button } from "@/ui/components/ui/button";

interface GuestbookMessageProps {
  message: string;
}

const GuestbookMessage = ({ message }: GuestbookMessageProps) => {
  const messageRef = useRef<HTMLParagraphElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClipped, setIsClipped] = useState(false);

  useEffect(() => {
    const element = messageRef.current;
    // 펼친 글은 잘리지 않으므로 이때 재면 접기 버튼이 사라진다.
    if (!element || isExpanded) return;

    // 관찰을 시작할 때도 한 번 알려주므로 처음 상태를 따로 판정하지 않는다.
    const resizeObserver = new ResizeObserver(() =>
      setIsClipped(element.scrollHeight > element.clientHeight),
    );
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [isExpanded, message]);

  return (
    <>
      <p
        ref={messageRef}
        className={cn(
          "text-muted-foreground mt-1 text-start text-sm wrap-break-word",
          !isExpanded && "line-clamp-3",
        )}
      >
        {message}
      </p>
      {isClipped && (
        <Button
          type="button"
          variant="link"
          size="sm"
          aria-expanded={isExpanded}
          className="flex h-auto px-0 py-1"
          onClick={() => setIsExpanded((previous) => !previous)}
        >
          {isExpanded ? "접기" : "더 보기"}
        </Button>
      )}
    </>
  );
};

export { GuestbookMessage };
