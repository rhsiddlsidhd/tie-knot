"use client";
import { Button } from "@/ui/components/ui/button";
import { openApp } from "@/client/integrations/deeplink/open-app";
import type { NullableCoordinates } from "@/domain/geo";

import type { NavigationGeo } from "@/client/hooks/useNavigationGeo";
import Image from "next/image";
import React from "react";

const NAVIGATION_BUTTONS = [
  {
    name: "네이버지도",
    path: "navermap.webp",
    onClick: ({
      current,
      target,
      address,
    }: {
      current: NullableCoordinates;
      target: NullableCoordinates;
      address: string;
    }) =>
      current &&
      target &&
      address &&
      openApp.openNaverMap({ current, target, address }),
  },
  {
    name: "티맵",
    path: "tmap.webp",
    onClick: ({ address }: { address: string }) =>
      address && openApp.openTmap(address),
  },
  {
    name: "카카오내비",
    path: "kakaonavi.webp",
    onClick: ({
      current,
      target,
      address,
    }: {
      current: NullableCoordinates;
      target: NullableCoordinates;
      address: string;
    }) =>
      current &&
      target &&
      address &&
      openApp.openKakaoMap({ current, target, address }),
  },
] as const;

interface VenueNavigationProps {
  address: string;
  geoState: NavigationGeo;
}

const VenueNavigation = ({ address, geoState }: VenueNavigationProps) => {
  return (
    <div className="space-y-2 text-left">
      <p className="text-sm font-bold sm:text-base">네비게이션</p>
      <p className="text-muted-foreground text-xs sm:text-sm">
        원하시는 앱을 선택하시면 길안내가 시작됩니다.
      </p>
      <div className="flex flex-col gap-2">
        {NAVIGATION_BUTTONS.map((nav, i) => {
          return (
            <Button
              variant="outline"
              key={i}
              onClick={() => {
                nav.onClick({
                  address: address,
                  current: geoState.current,
                  target: geoState.target,
                });
              }}
            >
              <span className="relative inline-block aspect-square w-4 shrink-0">
                <Image
                  src={`/assets/provider/${nav.path}`}
                  fill
                  alt="provider image"
                  className="object-cover"
                  sizes="16px"
                />
              </span>
              <span className="shrink-0 grow-0">{nav.name}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
};

export { VenueNavigation };
