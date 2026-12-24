import { ArrowLeft, Plus } from "lucide-react";

import { ROUTES } from "@/domain/route";
import type { AdminPageHeaderLink } from "../../_components/AdminPageHeader";

const PREMIUM_FEATURE_PAGE_LINKS = [
  { label: "기능 등록", href: ROUTES.admin.premiumFeatures.new, icon: Plus },
] as const satisfies readonly AdminPageHeaderLink[];

/** 등록·수정 화면 머리말의 링크 */
const PREMIUM_FEATURE_FORM_PAGE_LINKS = [
  {
    label: "기능 목록",
    href: ROUTES.admin.premiumFeatures.root,
    icon: ArrowLeft,
  },
] as const satisfies readonly AdminPageHeaderLink[];

export { PREMIUM_FEATURE_PAGE_LINKS, PREMIUM_FEATURE_FORM_PAGE_LINKS };
