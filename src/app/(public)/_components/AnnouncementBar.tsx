"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import type { Announcement } from "@/domain/announcement";
import { useIntervalIndex } from "../_hooks/useIntervalIndex";

interface AnnouncementBarProps {
  items: Announcement[];
  activeIndex?: number;
  interval?: number;
}

const AnnouncementBar = ({
  items,
  activeIndex,
  interval = 4000,
}: AnnouncementBarProps) => {
  const shouldReduceMotion = useReducedMotion();
  const { currentIndex } = useIntervalIndex({
    length: items.length,
    interval,
    isPaused: activeIndex !== undefined || shouldReduceMotion === true,
  });

  const currentAnnouncement = items[activeIndex ?? currentIndex];
  if (!currentAnnouncement) return null;

  return (
    <div className="bg-foreground text-background relative flex min-h-9 items-center justify-center overflow-hidden text-xs font-medium tracking-tight">
      <div className="container mx-auto flex items-center justify-center px-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentAnnouncement.id}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
            className="flex items-center gap-2"
          >
            <span>{currentAnnouncement.text}</span>
            {currentAnnouncement.link && (
              <Link
                href={currentAnnouncement.link}
                className="hover:text-background/70 group inline-flex items-center gap-1 underline underline-offset-2 transition-colors"
              >
                지금 확인
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export { AnnouncementBar };
