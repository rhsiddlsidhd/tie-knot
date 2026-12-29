"use client";

import { motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";

import { GuestbookMessage } from "@/ui/components/molecules/GuestbookMessage";

interface GuestbookEntryProps {
  id: string;
  author: string;
  message: string;
}

interface GuestbookListProps {
  status: "loading" | "ready";
  items: GuestbookEntryProps[];
  hasMore: boolean;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  sentinelRef: RefObject<HTMLDivElement | null>;
  /** 넘기지 않으면 삭제 버튼을 렌더하지 않는다. */
  onDeleteClick?: ((id: string) => void) | undefined;
}

// 소수점 오차 때문에 끝에서 표시가 남지 않게 한다.
const SCROLL_END_TOLERANCE_PX = 1;

const GuestbookList = ({
  status,
  items,
  hasMore,
  scrollContainerRef,
  sentinelRef,
  onDeleteClick,
}: GuestbookListProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  const [hasHiddenBelow, setHasHiddenBelow] = useState(false);

  useEffect(() => {
    const scrollArea = scrollContainerRef.current;
    const list = listRef.current;
    if (!scrollArea || !list) return;

    const updateHiddenBelow = () => {
      const { scrollTop, clientHeight, scrollHeight } = scrollArea;
      setHasHiddenBelow(
        scrollHeight - clientHeight - scrollTop > SCROLL_END_TOLERANCE_PX,
      );
    };

    // 관찰을 시작할 때도 한 번 알려주므로 처음 상태를 따로 판정하지 않는다.
    const resizeObserver = new ResizeObserver(updateHiddenBelow);
    resizeObserver.observe(scrollArea);
    resizeObserver.observe(list);
    scrollArea.addEventListener("scroll", updateHiddenBelow);
    return () => {
      resizeObserver.disconnect();
      scrollArea.removeEventListener("scroll", updateHiddenBelow);
    };
  }, [scrollContainerRef]);

  return (
    <div className="relative w-full">
      <div
        ref={scrollContainerRef}
        className="scrollbar-hide max-h-[480px] overflow-y-auto"
      >
        <ul ref={listRef} className="space-y-4 py-2">
          {status === "ready" && items.length === 0 && (
            <li className="text-muted-foreground py-6 text-center">
              등록된 방명록이 없습니다.
            </li>
          )}

          {status === "ready" &&
            items.map((item) => (
              <li
                className="border-border bg-card relative flex items-start gap-3 rounded-lg border p-3 shadow-sm"
                key={item.id}
              >
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative min-w-0 flex-1"
                >
                  <p className="text-foreground truncate text-start text-sm font-semibold">
                    {item.author}
                  </p>
                  <GuestbookMessage message={item.message} />
                  {onDeleteClick && (
                    <motion.button
                      aria-label={`${item.author}님의 글 삭제`}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute top-0 right-0 cursor-pointer"
                      onClick={() => onDeleteClick(item.id)}
                    >
                      <X className="h-4 w-4" />
                    </motion.button>
                  )}
                </motion.div>
              </li>
            ))}

          {status === "loading" && (
            <li className="text-muted-foreground py-6 text-center">
              방명록을 불러오는 중입니다.
            </li>
          )}

          {hasMore && <div ref={sentinelRef} className="h-4" />}
        </ul>
      </div>
      {hasHiddenBelow && (
        <div
          aria-hidden="true"
          data-slot="guestbook-list-fade"
          className="from-background pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t to-transparent"
        />
      )}
    </div>
  );
};

export { GuestbookList };
