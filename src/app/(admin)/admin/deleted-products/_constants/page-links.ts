import { ArrowLeft } from "lucide-react";

import { ROUTES } from "@/domain/route";
import type { AdminPageHeaderLink } from "../../_components/AdminPageHeader";

const DELETED_PRODUCT_PAGE_LINKS = [
  {
    label: "상품 목록",
    href: ROUTES.admin.products.root,
    icon: ArrowLeft,
    variant: "ghost",
  },
] as const satisfies readonly AdminPageHeaderLink[];

export { DELETED_PRODUCT_PAGE_LINKS };
