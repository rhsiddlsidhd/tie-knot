import Link from "next/link";
import { cn } from "@/lib/cn";
import {
  isActiveNavigationGroup,
  type NavigationGroup,
} from "@/domain/navigation";
import {
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuTrigger,
} from "@/ui/components/ui/navigation-menu";

interface CategoryNavigationGroupProps {
  item: NavigationGroup;
  activeHref: string | null;
}

const CategoryNavigationGroup = ({
  item,
  activeHref,
}: CategoryNavigationGroupProps) => {
  const isActive =
    activeHref !== null && isActiveNavigationGroup(item, activeHref);

  return (
    <NavigationMenuItem>
      <NavigationMenuTrigger
        aria-current={isActive ? "true" : undefined}
        className={cn(
          "bg-transparent",
          isActive && "bg-accent/50 text-accent-foreground",
        )}
      >
        {item.label}
      </NavigationMenuTrigger>
      {/* 원본은 768px 이상에서만 목록을 띄운다. 관리자 메뉴는 더 좁은 창에서도 보인다. */}
      <NavigationMenuContent className="absolute w-auto">
        <ul className="grid w-56 gap-1 p-2">
          {item.submenu.map((sub) => (
            <li key={sub.id}>
              <NavigationMenuLink
                asChild
                active={activeHref === sub.href}
                className={cn(
                  activeHref === sub.href &&
                    "bg-accent/50 text-accent-foreground",
                )}
              >
                <Link href={sub.href}>{sub.label}</Link>
              </NavigationMenuLink>
            </li>
          ))}
        </ul>
      </NavigationMenuContent>
    </NavigationMenuItem>
  );
};

export { CategoryNavigationGroup };
