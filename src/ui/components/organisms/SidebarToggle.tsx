"use client";

import { NAVIGATION_LABEL_BY_HREF } from "@/domain/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/ui/components/ui/breadcrumb";
import { SidebarTrigger } from "@/ui/components/ui/sidebar";

import Link from "next/link";
import { Fragment, useMemo } from "react";

const HIDDEN_SEGMENTS = ["admin"] as const;

// 현재 경로는 라우트 쪽(layout)이 읽어 넘긴다 — 공용 컴포넌트는 라우터 훅을 쓰지 않는다.
interface SidebarToggleProps {
  pathname: string;
  currentLabel?: string | null;
}

const SidebarToggle = ({
  pathname: pathName,
  currentLabel,
}: SidebarToggleProps) => {
  const breadcrumbs = useMemo(() => {
    const segments = pathName.split("/").filter(Boolean);

    const visible = segments.filter(
      (segment, index) =>
        index === segments.length - 1 ||
        !HIDDEN_SEGMENTS.some((hidden) => hidden === segment),
    );

    return [
      ...visible.map((seg) => {
        const href =
          "/" + segments.slice(0, segments.indexOf(seg) + 1).join("/");

        return { label: NAVIGATION_LABEL_BY_HREF[href] ?? seg, href };
      }),
    ];
  }, [pathName]);

  return (
    <header className="flex items-center gap-2">
      <SidebarTrigger />
      <Breadcrumb>
        <BreadcrumbList>
          {breadcrumbs.map((value, idx) => (
            <Fragment key={value.label}>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href={value.href}>{value.label}</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              {(idx < breadcrumbs.length - 1 || currentLabel) && (
                <BreadcrumbSeparator />
              )}
            </Fragment>
          ))}
          {currentLabel && (
            <BreadcrumbItem>
              <BreadcrumbPage>{currentLabel}</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  );
};

export { SidebarToggle };
