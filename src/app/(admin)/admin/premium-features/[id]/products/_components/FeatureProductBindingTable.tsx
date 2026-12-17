"use client";

import { FilterSelect } from "@/ui/components/molecules/FilterSelect";
import { DataTable } from "@/ui/components/organisms/DataTable";
import { useOffsetList } from "@/ui/hooks/useOffsetList";
import type {
  FeatureProductBinding,
  FeatureProductBindingSortKey,
} from "@/core/domain/premium-feature";
import {
  FEATURE_PRODUCT_BINDING_SORT_KEYS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTERS,
} from "@/core/domain/premium-feature";
import { ATTACHED_FILTER_OPTIONS } from "../_constants/filterOptions";
import { FEATURE_PRODUCT_BINDING_TABLE_COLUMNS } from "../_constants/tableColumns";
import { FeatureProductBindingRow } from "./FeatureProductBindingRow";

interface FeatureProductBindingTableProps {
  featureId: string;
}

const FeatureProductBindingTable = ({
  featureId,
}: FeatureProductBindingTableProps) => {
  const table = useOffsetList<
    FeatureProductBinding,
    FeatureProductBindingSortKey,
    { attached: typeof FEATURE_PRODUCT_BINDING_STATUS_FILTERS }
  >({
    endpoint: `/api/admin/premium-features/${featureId}/products`,
    sortKeys: FEATURE_PRODUCT_BINDING_SORT_KEYS,
    params: { attached: FEATURE_PRODUCT_BINDING_STATUS_FILTERS },
  });

  const refresh = () => {
    void table.mutate();
  };

  return (
    <DataTable
      list={table}
      columns={FEATURE_PRODUCT_BINDING_TABLE_COLUMNS}
      filters={
        <FilterSelect
          ariaLabel="연결 여부 필터"
          allOptionLabel="전체 연결 여부"
          options={ATTACHED_FILTER_OPTIONS}
          value={table.params.attached}
          onValueChange={(value) => table.setParam("attached", value)}
        />
      }
      search={{ label: "상품 검색", placeholder: "상품명으로 검색" }}
      emptyDescription="연결할 수 있는 프리미엄 상품이 없습니다"
      isFiltered={table.params.attached !== null}
      renderRow={(product) => (
        <FeatureProductBindingRow
          key={product._id}
          product={product}
          featureId={featureId}
          onRefreshed={refresh}
        />
      )}
    />
  );
};

export { FeatureProductBindingTable };
