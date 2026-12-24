import { Plus, Trash2 } from "lucide-react";

import { ROUTES } from "@/domain/route";
import type { AdminPageHeaderLink } from "../../_components/AdminPageHeader";

const PRODUCT_PAGE_LINKS = [
  {
    label: "휴지통",
    href: ROUTES.admin.deletedProducts,
    icon: Trash2,
    variant: "outline",
  },
  { label: "상품 등록", href: ROUTES.admin.products.new, icon: Plus },
] as const satisfies readonly AdminPageHeaderLink[];

export { PRODUCT_PAGE_LINKS };
