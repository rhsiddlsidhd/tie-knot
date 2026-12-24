import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SWRConfig } from "swr";

import { verifySession } from "@/server/data/auth";
import { listPremiumFeaturesByIds } from "@/server/data/premium-feature";
import { listAdminFeatureProductBindings } from "@/server/data/product";
import { setProductPremiumFeatureAction } from "@/server/actions/set-product-premium-feature-action";
import {
  FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTERS,
  type FeatureProductBinding,
  type FeatureProductBindingSortKey,
} from "@/domain/premium-feature";
import { ROUTES } from "@/domain/route";
import { safeParseFeatureProductBindingListQuery } from "@/domain/schemas/feature-product-binding-list";
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";
import {
  AdminPageHeader,
  type AdminPageHeaderLink,
} from "../../../_components/AdminPageHeader";
import { AdminDataTable } from "../../../_components/AdminDataTable";
import { FEATURE_PRODUCT_BINDING_TABLE_COLUMNS } from "./_constants/table-columns";

const FeatureProductsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");

  const { id } = await params;
  const [feature] = await listPremiumFeaturesByIds([id]);
  if (!feature) notFound();

  const endpoint = `/api/admin/premium-features/${id}/products`;
  const columns: readonly DataTableColumn<
    FeatureProductBindingSortKey,
    FeatureProductBinding
  >[] = [
    {
      key: "attached",
      label: "연결",
      sort: null,
      width: 64,
      cell: {
        type: "toggle",
        label: "연결",
        labelKey: "title",
        action: setProductPremiumFeatureAction.bind(null, id),
      },
    },
    ...FEATURE_PRODUCT_BINDING_TABLE_COLUMNS,
  ];

  const filters = [
    {
      param: "attached",
      label: "연결 여부",
      options: FEATURE_PRODUCT_BINDING_STATUS_FILTERS.map((value) => ({
        value,
        label: FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS[value],
      })),
    },
  ];
  const { listKey, listSearchParams } = resolveOffsetListRequest(
    endpoint,
    await searchParams,
    { columns: columns, filters },
  );
  const featureProductBindingListQueryResult =
    safeParseFeatureProductBindingListQuery(listSearchParams);
  if (!featureProductBindingListQueryResult.success)
    redirect(ROUTES.admin.premiumFeatures.products(id));
  const featureProductBindingList = await listAdminFeatureProductBindings(
    id,
    featureProductBindingListQueryResult.data,
  );

  // 기능 id가 들어가는 경로라 상수로 두지 못하고 여기서 만든다.
  const links: readonly AdminPageHeaderLink[] = [
    {
      label: "기능 수정",
      href: ROUTES.admin.premiumFeatures.edit(id),
      icon: ArrowLeft,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="연결 상품"
        description="체크하면 바로 반영됩니다. 프리미엄 상품만 목록에 표시됩니다."
        links={links}
      />
      <p className="font-medium">{`기능: ${feature.label}`}</p>
      <SWRConfig value={{ fallback: { [listKey]: featureProductBindingList } }}>
        <AdminDataTable<FeatureProductBinding, FeatureProductBindingSortKey>
          endpoint={endpoint}
          columns={columns}
          filters={filters}
          searchField={{
            label: "상품명 검색",
            placeholder: "상품명을 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default FeatureProductsPage;
