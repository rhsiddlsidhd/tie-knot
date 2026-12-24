import type { NavigationItem } from "@/domain/navigation";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  MessageSquareText,
  Package,
  Settings,
  ShoppingCart,
  Star,
  Trash2,
  User,
  Users,
} from "lucide-react";

const NAVIGATION_ICONS_BY_ID: Partial<
  Record<NavigationItem["id"], LucideIcon>
> = {
  dashboard: LayoutDashboard,
  products: Package,
  "premium-features": Star,
  orders: ShoppingCart,
  reviews: MessageSquareText,
  users: Users,
  "deleted-products": Trash2,
  settings: Settings,
  profile: User,
};

interface NavigationIconProps {
  id: NavigationItem["id"];
  className?: string;
}

function NavigationIcon({ id, className }: NavigationIconProps) {
  const Icon = NAVIGATION_ICONS_BY_ID[id];
  return Icon ? <Icon className={className} /> : null;
}

export { NavigationIcon };
