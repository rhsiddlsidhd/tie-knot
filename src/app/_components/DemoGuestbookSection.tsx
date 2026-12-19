"use client";

import { Button } from "@/ui/components/ui/button";
import { EyebrowSection } from "@/ui/components/organisms/EyebrowSection";
import { GuestbookList } from "@/ui/components/organisms/GuestbookList";
import { PenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_PAGE_SIZE } from "@/domain/cursor";
import { ROUTES } from "@/domain/route";
import { useGuestbookDemo } from "@/client/context/guestbook-demo/useGuestbookDemo";
import { useGuestbookModalStore } from "@/client/stores/useGuestbookModalStore";

// 데모 방명록은 실제 API를 호출하지 않는다 — 목데이터를 로컬에서 페이지 크기만큼
// 순차로 드러내는 방식으로 LiveGuestbookSection의 커서 무한스크롤 UX를 흉내낸다.
const DemoGuestbookSection = () => {
  const [{ entries }] = useGuestbookDemo();
  const setIsOpen = useGuestbookModalStore((state) => state.setIsOpen);
  const [revealedCount, setRevealedCount] = useState(DEFAULT_PAGE_SIZE);

  const items = entries
    .slice(0, revealedCount)
    .map(({ id, author, message }) => ({ id, author, message }));
  const hasMore = revealedCount < entries.length;

  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasMore) return;
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRevealedCount((count) =>
            Math.min(count + DEFAULT_PAGE_SIZE, entries.length),
          );
        }
      },
      { root: scrollContainerRef.current, rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, entries.length]);

  return (
    <EyebrowSection eyebrow="GUESTBOOK" heading="방명록">
      <div className="flex flex-col items-center gap-4">
        <div className="h-full">
          <GuestbookList
            status="ready"
            items={items}
            hasMore={hasMore}
            scrollContainerRef={scrollContainerRef}
            sentinelRef={sentinelRef}
            onDeleteClick={(id) =>
              setIsOpen({
                isOpen: true,
                type: "DELETE_GUESTBOOK",
                payload: { id, publicKey: ROUTES.preview.samplePublicKey },
              })
            }
          />
        </div>

        <Button
          variant="secondary"
          onClick={() =>
            setIsOpen({
              isOpen: true,
              type: "WRITE_GUESTBOOK",
              payload: { publicKey: ROUTES.preview.samplePublicKey },
            })
          }
          className="w-full gap-2 px-8 py-6 sm:w-auto"
        >
          <PenLine className="h-5 w-5" />
          <span className="font-semibold">방명록 작성하기</span>
        </Button>
      </div>
    </EyebrowSection>
  );
};

export { DemoGuestbookSection };
