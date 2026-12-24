"use client";
import { useState } from "react";
import Link from "next/link";
import { NavigationIcon } from "@/ui/components/atoms/NavigationIcon";
import { ChevronRight } from "lucide-react";
import type { NavigationGroup, NavigationItem } from "@/domain/navigation";
import { NAVIGATION_BY_TYPE } from "@/domain/navigation";
import { ROUTES } from "@/domain/route";
import { cn } from "@/lib/cn";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/ui/components/ui/popover";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/ui/components/ui/sidebar";

type NavigationEntry =
  | ({ kind: "group" } & NavigationGroup)
  | ({ kind: "link" } & NavigationItem);

const buildSortedEntries = (
  groups: NavigationGroup[],
  links: NavigationItem[],
): NavigationEntry[] =>
  [
    ...groups.map((group, index) => ({
      ...group,
      kind: "group" as const,
      order: group.order ?? index,
    })),
    ...links.map((link, index) => ({
      ...link,
      kind: "link" as const,
      order: link.order ?? groups.length + index,
    })),
  ].sort((a, b) => a.order - b.order);

// 대시보드 경로는 모든 관리자 경로의 앞부분이라, 정확히 그 화면일 때만 일치로 본다.
const isWithinHref = (pathname: string, href: string) =>
  pathname === href ||
  (href !== ROUTES.admin.dashboard && pathname.startsWith(`${href}/`));

// 하위 경로(/admin/products/new, /admin/premium-features/{id}/products)에서도 메뉴 하나가
// 활성으로 보이도록, 현재 경로를 포함하는 메뉴 경로 중 가장 긴 것을 고른다.
const findActiveHref = (pathname: string, hrefs: string[]) =>
  hrefs
    .filter((href) => isWithinHref(pathname, href))
    .reduce<
      string | null
    >((longest, href) => (longest === null || href.length > longest.length ? href : longest), null);

// 현재 경로는 라우트 쪽(layout)이 읽어 넘긴다 — 공용 컴포넌트는 라우터 훅을 쓰지 않는다.
const SidebarNavigationMenu = ({
  type,
  pathname,
  onNavigate,
}: {
  type: keyof typeof NAVIGATION_BY_TYPE;
  pathname: string;
  onNavigate?: () => void;
}) => {
  const { state, isMobile } = useSidebar();
  const linkProps = onNavigate !== undefined ? { onClick: onNavigate } : {};
  const { groups, links } = NAVIGATION_BY_TYPE[type];
  const activeHref = findActiveHref(pathname, [
    ...groups.flatMap((group) => group.submenu.map((subItem) => subItem.href)),
    ...links.map((link) => link.href),
  ]);
  const activeGroupId =
    groups.find((group) =>
      group.submenu.some((subItem) => subItem.href === activeHref),
    )?.id ?? null;
  const [openGroupIds, setOpenGroupIds] = useState<Set<string>>(
    () => new Set(activeGroupId ? [activeGroupId] : []),
  );
  // 다른 그룹의 메뉴로 이동했을 때만 그 그룹을 펼친다. 펼친 뒤에는 사용자가 접을 수 있다.
  const [expandedForGroupId, setExpandedForGroupId] = useState(activeGroupId);
  if (expandedForGroupId !== activeGroupId) {
    setExpandedForGroupId(activeGroupId);
    if (activeGroupId) {
      setOpenGroupIds((prev) => new Set(prev).add(activeGroupId));
    }
  }
  const isCollapsedRail = state === "collapsed" && !isMobile;

  const toggleGroup = (id: string) => {
    setOpenGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const entries = buildSortedEntries(groups, links);

  return (
    <SidebarMenu className="gap-1 px-2 py-4">
      {entries.map((entry) => {
        if (entry.kind === "link") {
          return (
            <SidebarMenuItem key={entry.id}>
              <SidebarMenuButton
                asChild
                tooltip={entry.label}
                isActive={activeHref === entry.href}
              >
                <Link href={entry.href} {...linkProps}>
                  <NavigationIcon id={entry.id} />
                  <span>{entry.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        }

        const isOpen = openGroupIds.has(entry.id);
        const groupButton = (
          <SidebarMenuButton
            type="button"
            isActive={entry.id === activeGroupId}
            {...(isCollapsedRail ? {} : { tooltip: entry.label })}
            aria-expanded={isCollapsedRail ? undefined : isOpen}
            onClick={isCollapsedRail ? undefined : () => toggleGroup(entry.id)}
          >
            <NavigationIcon id={entry.id} />
            <span>{entry.label}</span>
            {!isCollapsedRail && (
              <ChevronRight
                className={cn(
                  "ml-auto transition-transform duration-200",
                  isOpen && "rotate-90",
                )}
              />
            )}
          </SidebarMenuButton>
        );

        if (isCollapsedRail) {
          return (
            <SidebarMenuItem key={entry.id}>
              <Popover>
                <PopoverTrigger asChild>{groupButton}</PopoverTrigger>
                <PopoverContent side="right" align="start" className="w-48 p-1">
                  <p className="text-muted-foreground px-2 py-1.5 text-xs font-medium">
                    {entry.label}
                  </p>
                  {entry.submenu.map((subItem) => (
                    <Link
                      key={subItem.id}
                      href={subItem.href}
                      {...linkProps}
                      className={cn(
                        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground block rounded-sm px-2 py-1.5 text-sm",
                        activeHref === subItem.href &&
                          "bg-sidebar-accent text-sidebar-accent-foreground",
                      )}
                    >
                      {subItem.label}
                    </Link>
                  ))}
                </PopoverContent>
              </Popover>
            </SidebarMenuItem>
          );
        }

        return (
          <SidebarMenuItem key={entry.id}>
            {groupButton}
            {isOpen && (
              <SidebarMenuSub>
                {entry.submenu.map((subItem) => (
                  <SidebarMenuSubItem key={subItem.id}>
                    <SidebarMenuSubButton
                      asChild
                      isActive={activeHref === subItem.href}
                    >
                      <Link href={subItem.href} {...linkProps}>
                        {subItem.label}
                      </Link>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            )}
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
};

export { SidebarNavigationMenu };
