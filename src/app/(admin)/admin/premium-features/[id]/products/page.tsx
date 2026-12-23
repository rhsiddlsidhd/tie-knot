import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SWRConfig, type SWRConfigValue } from "swr";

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
import { parseFeatureProductBindingListQuery } from "@/domain/schemas/feature-product-binding-list";
import {
  buildOffsetListKey,
  buildOffsetListSearchParams,
  getSortKeys,
  parseOffsetListQuery,
} from "@/lib/offset-list-query";
import type { DataTableColumn } from "@/ui/components/organisms/DataTable";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminDataTable } from "../../../_components/AdminDataTable";
import { FEATURE_PRODUCT_BINDING_TABLE_COLUMNS } from "./_constants/tableColumns";

const FeatureProductsPage = async ({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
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

  const urlParams = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    const firstValue = Array.isArray(value) ? value[0] : value;
    if (firstValue !== undefined) urlParams.set(name, firstValue);
  }
  const query = parseOffsetListQuery(urlParams, {
    sortKeys: getSortKeys(columns),
    params: { attached: FEATURE_PRODUCT_BINDING_STATUS_FILTERS },
  });
  const initialKey = buildOffsetListKey(endpoint, query);
  const listInput = parseFeatureProductBindingListQuery(
    buildOffsetListSearchParams(endpoint, query),
  );
  // 검증에 실패한 쿼리는 cacheData 없이 넘겨 클라이언트 조회의 인라인 오류로 보여준다.
  // 목록 조회 실패는 그대로 던져 error.tsx가 처리한다.
  const swrConfig: SWRConfigValue = listInput.success
    ? {
        cacheData: {
          [initialKey]: await listAdminFeatureProductBindings(
            id,
            listInput.data,
          ),
        },
      }
    : {};

  return (
    <ListPage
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
    >
      <SWRConfig value={swrConfig}>
        <AdminDataTable<FeatureProductBinding, FeatureProductBindingSortKey>
          endpoint={endpoint}
          rowKey="_id"
          columns={columns}
          emptyMessage="연결할 수 있는 프리미엄 상품이 없습니다"
          filters={[
            {
              param: "attached",
              label: "연결 여부",
              options: FEATURE_PRODUCT_BINDING_STATUS_FILTERS.map((value) => ({
                value,
                label: FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS[value],
              })),
            },
          ]}
          search={{
            label: "상품명 검색",
            placeholder: "상품명을 입력하세요.",
          }}
        />
      </SWRConfig>
    </ListPage>
  );
};

export default FeatureProductsPage;
