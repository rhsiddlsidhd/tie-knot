import { Plus } from "lucide-react";

import { verifySession } from "@/server/data/auth";
import { listAdminPremiumFeatures } from "@/server/data/premium-feature";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import {
  PREMIUM_FEATURE_STATUS_LABELS,
  PREMIUM_FEATURE_STATUSES,
  type AdminPremiumFeatureSortKey,
  type PremiumFeature,
} from "@/domain/premium-feature";
import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { AdminDataTable } from "../_components/AdminDataTable";
import { PREMIUM_FEATURE_TABLE_ACTIONS } from "./_constants/table-actions";
import { PREMIUM_FEATURE_TABLE_COLUMNS } from "./_constants/table-columns";

const ADMIN_PREMIUM_FEATURES_ENDPOINT = "/api/admin/premium-features";

const Page = async () => {
  await verifySession("ADMIN");
  const filters = [
    {
      param: "status",
      label: "상태",
      options: PREMIUM_FEATURE_STATUSES.map((status) => ({
        value: status,
        label: PREMIUM_FEATURE_STATUS_LABELS[status],
      })),
    },
  ];
  const premiumFeatureList = await listAdminPremiumFeatures({});

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.premiumFeatures.root]}
        description="상품에 추가할 수 있는 유료 기능을 관리합니다."
        actions={
          <LinkButton href={ROUTES.admin.premiumFeatures.new}>
            <Plus className="mr-2 h-5 w-5" />
            기능 등록
          </LinkButton>
        }
      />
      <AdminDataTable<PremiumFeature, AdminPremiumFeatureSortKey>
        endpoint={ADMIN_PREMIUM_FEATURES_ENDPOINT}
        initialList={premiumFeatureList}
        columns={PREMIUM_FEATURE_TABLE_COLUMNS}
        filters={filters}
        actions={PREMIUM_FEATURE_TABLE_ACTIONS}
        search={{
          label: "기능 코드 또는 이름 검색",
          placeholder: "기능 코드 또는 기능 이름을 입력하세요.",
        }}
      />
    </div>
  );
};

export default Page;
