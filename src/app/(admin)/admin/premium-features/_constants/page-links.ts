import { Plus } from "lucide-react";

import { ROUTES } from "@/domain/route";
import type { AdminPageHeaderLink } from "../../_components/AdminPageHeader";

const PREMIUM_FEATURE_PAGE_LINKS = [
  { label: "기능 등록", href: ROUTES.admin.premiumFeatures.new, icon: Plus },
] as const satisfies readonly AdminPageHeaderLink[];

export { PREMIUM_FEATURE_PAGE_LINKS };
