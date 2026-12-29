"use client";

import { usePathname } from "next/navigation";
import type { NavigationSection } from "@/domain/navigation";
import { CategoryNavigationGroup } from "./CategoryNavigationGroup";
import { GeneralNavigationLinks } from "./GeneralNavigationLinks";
import {
  NavigationMenu,
  NavigationMenuList,
} from "@/ui/components/ui/navigation-menu";

const HeaderNavigationMenu = ({ groups, links }: NavigationSection) => {
  const pathname = usePathname();

  return (
    <NavigationMenu className="hidden lg:flex" viewport={false}>
      <NavigationMenuList aria-label="카테고리">
        <CategoryNavigationGroup items={groups} pathname={pathname} />
        <GeneralNavigationLinks items={links} pathname={pathname} />
      </NavigationMenuList>
    </NavigationMenu>
  );
};

export { HeaderNavigationMenu };
