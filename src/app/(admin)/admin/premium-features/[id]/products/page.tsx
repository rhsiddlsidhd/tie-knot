import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { verifySession } from "@/server/data/auth";
import { getPremiumFeatureService } from "@/server/data/premium-feature";
import { listAdminFeatureProductBindings } from "@/server/data/product";
import { setProductPremiumFeatureAction } from "@/server/actions/set-product-premium-feature-action";
import {
  FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTERS,
  type FeatureProductBinding,
  type FeatureProductBindingSortKey,
} from "@/domain/premium-feature";
import { ROUTES } from "@/domain/route";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { AdminPageHeader } from "../../../_components/AdminPageHeader";
import { AdminDataTable } from "../../../_components/AdminDataTable";
import { FEATURE_PRODUCT_BINDING_TABLE_COLUMNS } from "./_constants/tableColumns";

const FeatureProductsPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  await verifySession("ADMIN");

  const { id } = await params;
  const [feature] = await getPremiumFeatureService([id]);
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
  const featureProductBindingList = await listAdminFeatureProductBindings(
    id,
    {},
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={`"${feature.label}" 연결 상품`}
        description="체크하면 바로 반영됩니다. 프리미엄 상품만 목록에 표시됩니다."
        actions={
          <LinkButton
            variant="ghost"
            size="sm"
            href={ROUTES.admin.premiumFeatures.root}
          >
            <ArrowLeft className="mr-1 h-4 w-4" />
            기능 목록
          </LinkButton>
        }
      />
      <AdminDataTable<FeatureProductBinding, FeatureProductBindingSortKey>
        endpoint={endpoint}
        initialPage={featureProductBindingList}
        rowKey="_id"
        columns={columns}
        emptyMessage="연결할 수 있는 프리미엄 상품이 없습니다"
        filters={filters}
        search={{
          label: "상품명 검색",
          placeholder: "상품명을 입력하세요.",
        }}
      />
    </div>
  );
};

export default FeatureProductsPage;
