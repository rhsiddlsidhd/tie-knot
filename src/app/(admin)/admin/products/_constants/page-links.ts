import { ArrowLeft, Plus, Trash2 } from "lucide-react";

import { ROUTES } from "@/domain/route";
import type { AdminPageHeaderLink } from "../../_components/AdminPageHeader";

const PRODUCT_PAGE_LINKS = [
  {
    label: "휴지통",
    href: ROUTES.admin.deletedProducts,
    icon: Trash2,
  },
  { label: "상품 등록", href: ROUTES.admin.products.new, icon: Plus },
] as const satisfies readonly AdminPageHeaderLink[];

/** 등록·수정 화면 머리말의 링크 */
const PRODUCT_FORM_PAGE_LINKS = [
  { label: "상품 목록", href: ROUTES.admin.products.root, icon: ArrowLeft },
] as const satisfies readonly AdminPageHeaderLink[];

export { PRODUCT_PAGE_LINKS, PRODUCT_FORM_PAGE_LINKS };
