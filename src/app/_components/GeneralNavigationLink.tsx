import Link from "next/link";
import type { NavigationItem } from "@/domain/navigation";
import { cn } from "@/lib/cn";
import {
  NavigationMenuItem,
  NavigationMenuLink,
  navigationMenuTriggerStyle,
} from "@/ui/components/ui/navigation-menu";

interface GeneralNavigationLinkProps {
  item: NavigationItem;
  activeHref: string | null;
}

const GeneralNavigationLink = ({
  item,
  activeHref,
}: GeneralNavigationLinkProps) => {
  const isActive = activeHref === item.href;

  return (
    <NavigationMenuItem>
      <NavigationMenuLink
        asChild
        active={isActive}
        className={cn(
          navigationMenuTriggerStyle(),
          "bg-transparent",
          isActive && "bg-accent/50 text-accent-foreground",
        )}
      >
        <Link href={item.href}>{item.label}</Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  );
};

export { GeneralNavigationLink };
