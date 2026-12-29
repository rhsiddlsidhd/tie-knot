// 서버 컴포넌트로 두면 이 화면의 내용이 모든 화면의 HTML에 실린다.
"use client";

import Link from "next/link";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ROUTES } from "@/domain/route";
import { cn } from "@/lib/cn";

// Tailwind의 ease-out은 CSS 키워드 ease-out과 곡선이 달라 키워드를 직접 지정한다.
const RISE_ANIMATION =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:ease-[ease-out]";

export default function NotFound() {
  return (
    <main
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden"
      style={{ background: "oklch(0.985 0.006 75)" }}
    >
      {/* Dot grid texture */}
      <div
        className="motion-safe:animate-in motion-safe:fade-in motion-safe:fill-mode-both pointer-events-none absolute inset-0 motion-safe:delay-200 motion-safe:duration-1200 motion-safe:ease-[ease-out]"
        style={{
          backgroundImage:
            "radial-gradient(circle, oklch(0.5 0.02 60 / 0.18) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Ambient glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 50% 50%, oklch(0.92 0.04 80 / 0.4), transparent 70%)",
        }}
      />

      {/* Ghost 404 */}
      <div
        className="text-foreground motion-safe:animate-ghost-pulse pointer-events-none absolute font-serif leading-none font-black opacity-4 select-none"
        style={{
          fontSize: "clamp(160px, 38vw, 380px)",
          letterSpacing: "-0.06em",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      >
        404
      </div>

      {/* Main card — floating */}
      <div className="motion-safe:animate-card-float relative z-10 flex flex-col items-center">
        {/* Top flourish */}
        <div
          className={cn(
            "mb-8 flex items-center gap-4 motion-safe:delay-100",
            RISE_ANIMATION,
          )}
        >
          <div
            className="h-px w-20"
            style={{
              background:
                "linear-gradient(to right, transparent, oklch(0.5 0.02 60 / 0.4))",
            }}
          />
          <span
            className="font-serif text-base"
            style={{ color: "oklch(0.5 0.02 60 / 0.5)" }}
          >
            ✦
          </span>
          <div
            className="h-px w-20"
            style={{
              background:
                "linear-gradient(to left, transparent, oklch(0.5 0.02 60 / 0.4))",
            }}
          />
        </div>

        {/* Envelope card */}
        <div
          className={cn(
            "relative flex flex-col items-center px-12 py-14 motion-safe:delay-250",
            RISE_ANIMATION,
          )}
          style={{
            minWidth: "min(90vw, 460px)",
            background: "oklch(1 0 0 / 0.85)",
            border: "1px solid oklch(0.75 0.03 60 / 0.25)",
            backdropFilter: "blur(12px)",
            boxShadow:
              "0 2px 0 oklch(0.75 0.03 60 / 0.15), 0 20px 60px -10px oklch(0.5 0.05 60 / 0.12)",
          }}
        >
          {/* Corner marks */}
          <div
            className="absolute top-3 left-3 h-4 w-4 border-t border-l"
            style={{ borderColor: "oklch(0.7 0.03 60 / 0.35)" }}
          />
          <div
            className="absolute top-3 right-3 h-4 w-4 border-t border-r"
            style={{ borderColor: "oklch(0.7 0.03 60 / 0.35)" }}
          />
          <div
            className="absolute bottom-3 left-3 h-4 w-4 border-b border-l"
            style={{ borderColor: "oklch(0.7 0.03 60 / 0.35)" }}
          />
          <div
            className="absolute right-3 bottom-3 h-4 w-4 border-r border-b"
            style={{ borderColor: "oklch(0.7 0.03 60 / 0.35)" }}
          />
          {/* Envelope icon */}
          <div className={cn("mb-6 motion-safe:delay-250", RISE_ANIMATION)}>
            <svg
              width="48"
              height="36"
              viewBox="0 0 48 36"
              fill="none"
              style={{ opacity: 0.25 }}
            >
              <rect
                x="1"
                y="1"
                width="46"
                height="34"
                rx="1"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M1 3l23 16L47 3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          {/* 404 number */}
          <p
            className={cn(
              "mb-1 font-serif leading-none font-black tracking-tighter motion-safe:delay-400",
              RISE_ANIMATION,
            )}
            style={{
              fontSize: "clamp(56px, 14vw, 80px)",
              color: "oklch(0.85 0.03 60)",
            }}
          >
            404
          </p>
          {/* Title */}
          <h1
            className={cn(
              "text-foreground font-serif text-xl font-semibold tracking-tight motion-safe:delay-400",
              RISE_ANIMATION,
            )}
          >
            페이지를 찾을 수 없습니다
          </h1>
          {/* Divider */}
          <div
            className={cn(
              "my-6 flex items-center gap-3 motion-safe:delay-600",
              RISE_ANIMATION,
            )}
          >
            <div
              className="h-px w-10"
              style={{ background: "oklch(0.7 0.03 60 / 0.3)" }}
            />
            <span
              className="font-serif text-xs"
              style={{ color: "oklch(0.7 0.03 60 / 0.5)" }}
            >
              ✦
            </span>
            <div
              className="h-px w-10"
              style={{ background: "oklch(0.7 0.03 60 / 0.3)" }}
            />
          </div>
          {/* Description */}
          <div className={cn("motion-safe:delay-600", RISE_ANIMATION)}>
            <TypographyMuted className="max-w-[260px] text-center leading-relaxed">
              요청하신 청첩장 또는 페이지가
              <br />
              존재하지 않거나 삭제되었습니다.
            </TypographyMuted>
          </div>
          {/* CTA button */}
          <div className={cn("mt-10 motion-safe:delay-750", RISE_ANIMATION)}>
            <Link
              href={ROUTES.home}
              className="border-foreground text-foreground hover:text-background focus-visible:text-background group relative inline-block overflow-hidden border px-10 py-3 font-serif text-sm font-medium tracking-widest transition-colors duration-[350ms] ease-out"
            >
              <span className="bg-foreground absolute inset-0 translate-y-full group-hover:translate-y-0 group-focus-visible:translate-y-0 motion-safe:transition-transform motion-safe:duration-350 motion-safe:ease-[cubic-bezier(0.76,0,0.24,1)]" />
              <span className="relative z-10">홈으로 돌아가기</span>
            </Link>
          </div>
        </div>

        {/* Bottom brand mark */}
        <div
          className={cn(
            "mt-8 flex items-center gap-3 motion-safe:delay-750",
            RISE_ANIMATION,
          )}
        >
          <div
            className="h-px w-10"
            style={{
              background:
                "linear-gradient(to right, transparent, oklch(0.5 0.02 60 / 0.3))",
            }}
          />
          <span
            className="font-serif text-xs tracking-widest"
            style={{ color: "oklch(0.5 0.02 60 / 0.45)" }}
          >
            Tie Knot
          </span>
          <div
            className="h-px w-10"
            style={{
              background:
                "linear-gradient(to left, transparent, oklch(0.5 0.02 60 / 0.3))",
            }}
          />
        </div>
      </div>
    </main>
  );
}
