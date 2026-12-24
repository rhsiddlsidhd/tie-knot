import { redirect } from "next/navigation";
import { SWRConfig } from "swr";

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
import { safeParseAdminPremiumFeatureListQuery } from "@/domain/schemas/admin-premium-feature-list";
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { AdminDataTable } from "../_components/AdminDataTable";
import { PREMIUM_FEATURE_PAGE_LINKS } from "./_constants/page-links";
import { PREMIUM_FEATURE_TABLE_ACTIONS } from "./_constants/table-actions";
import { PREMIUM_FEATURE_TABLE_COLUMNS } from "./_constants/table-columns";

const ADMIN_PREMIUM_FEATURES_ENDPOINT = "/api/admin/premium-features";

const Page = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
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
  const { listKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_PREMIUM_FEATURES_ENDPOINT,
    await searchParams,
    { columns: PREMIUM_FEATURE_TABLE_COLUMNS, filters },
  );
  const premiumFeatureListQueryResult =
    safeParseAdminPremiumFeatureListQuery(listSearchParams);
  if (!premiumFeatureListQueryResult.success)
    redirect(ROUTES.admin.premiumFeatures.root);
  const premiumFeatureList = await listAdminPremiumFeatures(
    premiumFeatureListQueryResult.data,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.premiumFeatures.root]}
        description="상품에 추가할 수 있는 유료 기능을 관리합니다."
        links={PREMIUM_FEATURE_PAGE_LINKS}
      />
      <SWRConfig value={{ fallback: { [listKey]: premiumFeatureList } }}>
        <AdminDataTable<PremiumFeature, AdminPremiumFeatureSortKey>
          endpoint={ADMIN_PREMIUM_FEATURES_ENDPOINT}
          columns={PREMIUM_FEATURE_TABLE_COLUMNS}
          filters={filters}
          actions={PREMIUM_FEATURE_TABLE_ACTIONS}
          searchField={{
            label: "기능 코드 또는 이름 검색",
            placeholder: "기능 코드 또는 기능 이름을 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default Page;
