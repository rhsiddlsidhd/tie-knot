"use client";

import { usePathname } from "next/navigation";
import {
  buildSortedEntries,
  findActiveHref,
  NAVIGATION_BY_TYPE,
  type NavigationType,
} from "@/domain/navigation";
import { cn } from "@/lib/cn";
import { CategoryNavigationGroup } from "./CategoryNavigationGroup";
import { GeneralNavigationLink } from "./GeneralNavigationLink";
import {
  NavigationMenu,
  NavigationMenuList,
} from "@/ui/components/ui/navigation-menu";

const MENU_LABEL_BY_TYPE = {
  MAIN: "카테고리",
  ADMIN: "관리자 메뉴",
} as const satisfies Record<NavigationType, string>;

interface HeaderNavigationMenuProps {
  type: NavigationType;
}

const HeaderNavigationMenu = ({ type }: HeaderNavigationMenuProps) => {
  const pathname = usePathname();
  const { groups, links } = NAVIGATION_BY_TYPE[type];
  const entries = buildSortedEntries(groups, links);
  // 쇼핑 메뉴의 링크는 경로가 같을 때만 현재 위치다(대분류 그룹은 하위 경로도 포함).
  // 관리자 메뉴는 하위 화면에서도 현재 위치로 표시한다.
  const activeHref =
    type === "ADMIN"
      ? findActiveHref(
          pathname,
          [...groups.flatMap(({ submenu }) => submenu), ...links].map(
            ({ href }) => href,
          ),
        )
      : pathname;

  return (
    <NavigationMenu
      // 관리자 화면에는 서랍이 없어 창이 좁아도 메뉴를 숨기지 않는다.
      className={cn(type === "MAIN" && "hidden lg:flex")}
      viewport={false}
    >
      <NavigationMenuList aria-label={MENU_LABEL_BY_TYPE[type]}>
        {entries.map((entry) =>
          entry.kind === "group" ? (
            <CategoryNavigationGroup
              key={entry.id}
              item={entry}
              activeHref={activeHref}
            />
          ) : (
            <GeneralNavigationLink
              key={entry.id}
              item={entry}
              activeHref={activeHref}
            />
          ),
        )}
      </NavigationMenuList>
    </NavigationMenu>
  );
};

export { HeaderNavigationMenu };
