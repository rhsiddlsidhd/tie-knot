import { Plus } from "lucide-react";
import { SWRConfig, type SWRConfigValue } from "swr";

import { verifySession } from "@/server/data/auth";
import { listAdminPremiumFeatures } from "@/server/data/premium-feature";
import { deletePremiumFeatureAction } from "@/server/actions/delete-premium-feature-action";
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
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { AdminDataTable } from "../_components/AdminDataTable";
import { PREMIUM_FEATURE_TABLE_COLUMNS } from "./_constants/tableColumns";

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
  const { initialKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_PREMIUM_FEATURES_ENDPOINT,
    await searchParams,
    { columns: PREMIUM_FEATURE_TABLE_COLUMNS, filters },
  );
  const listInput = safeParseAdminPremiumFeatureListQuery(listSearchParams);
  // 검증에 실패한 쿼리는 cacheData 없이 넘겨 클라이언트 조회의 인라인 오류로 보여준다.
  // 목록 조회 실패는 그대로 던져 error.tsx가 처리한다.
  const swrConfig: SWRConfigValue = listInput.success
    ? {
        cacheData: {
          [initialKey]: await listAdminPremiumFeatures(listInput.data),
        },
      }
    : {};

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
      <SWRConfig value={swrConfig}>
        <AdminDataTable<PremiumFeature, AdminPremiumFeatureSortKey>
          endpoint={ADMIN_PREMIUM_FEATURES_ENDPOINT}
          rowKey="_id"
          columns={PREMIUM_FEATURE_TABLE_COLUMNS}
          emptyMessage="등록된 프리미엄 기능이 없습니다"
          filters={filters}
          actions={{
            commands: [
              {
                kind: "modal",
                key: "edit",
                label: "수정",
                modal: "EDIT-PREMIUMFEATURE",
              },
              {
                kind: "action",
                key: "delete",
                label: "삭제",
                confirm: {
                  title: "프리미엄 기능 삭제",
                  description:
                    "삭제하면 복구할 수 없습니다. 이미 판매된 주문에는 영향을 주지 않습니다.",
                  fields: [{ key: "label", label: "기능 이름" }],
                },
                action: deletePremiumFeatureAction,
              },
              {
                kind: "link",
                key: "products",
                label: "연결 상품",
                href: ROUTES.admin.premiumFeatures.products("{id}"),
              },
            ],
          }}
          search={{
            label: "기능 코드 또는 이름 검색",
            placeholder: "기능 코드 또는 기능 이름을 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default Page;
