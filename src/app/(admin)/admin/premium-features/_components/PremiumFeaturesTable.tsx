"use client";

import { Badge } from "@/ui/components/ui/badge";
import { TableCell, TableRow } from "@/ui/components/ui/table";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { FilterSelect } from "@/ui/components/molecules/FilterSelect";
import { DataTable } from "@/ui/components/organisms/DataTable";
import { useOffsetList } from "@/ui/hooks/useOffsetList";
import type {
  AdminPremiumFeatureSortKey,
  PremiumFeature,
} from "@/core/domain/premium-feature";
import {
  ADMIN_PREMIUM_FEATURE_SORT_KEYS,
  ADMIN_PREMIUM_FEATURE_STATUS_FILTERS,
} from "@/core/domain/premium-feature";
import { formatKstDate } from "@/core/utils/date";
import { STATUS_FILTER_OPTIONS } from "../_constants/filterOptions";
import { PREMIUM_FEATURE_TABLE_COLUMNS } from "../_constants/tableColumns";
import { PremiumFeatureRowAction } from "./PremiumFeatureRowAction";

const PremiumFeaturesTable = () => {
  const table = useOffsetList<
    PremiumFeature,
    AdminPremiumFeatureSortKey,
    { status: typeof ADMIN_PREMIUM_FEATURE_STATUS_FILTERS }
  >({
    endpoint: "/api/admin/premium-features",
    sortKeys: ADMIN_PREMIUM_FEATURE_SORT_KEYS,
    params: { status: ADMIN_PREMIUM_FEATURE_STATUS_FILTERS },
  });

  const refresh = () => {
    void table.mutate();
  };

  return (
    <DataTable
      list={table}
      columns={PREMIUM_FEATURE_TABLE_COLUMNS}
      filters={
        <FilterSelect
          ariaLabel="상태 필터"
          allOptionLabel="전체 상태"
          options={STATUS_FILTER_OPTIONS}
          value={table.params.status}
          onValueChange={(value) => table.setParam("status", value)}
        />
      }
      search={{ label: "기능 검색", placeholder: "기능 코드, 기능 이름" }}
      emptyDescription="등록된 기능이 없습니다"
      isFiltered={table.params.status !== null}
      renderRow={(feature) => (
        <TableRow key={feature._id}>
          <TableCell>
            <Badge variant="outline" className="font-mono text-xs">
              {feature.code}
            </Badge>
          </TableCell>
          <TableCell className="font-medium">{feature.label}</TableCell>
          <TableCell className="max-w-xs">
            <TypographyMuted className="line-clamp-2">
              {feature.description}
            </TypographyMuted>
          </TableCell>
          <TableCell className="text-primary font-semibold">
            +{feature.additionalPrice.toLocaleString()}원
          </TableCell>
          <TableCell>
            <Badge variant={feature.isActive ? "default" : "secondary"}>
              {feature.isActive ? "등록 가능" : "등록 중단"}
            </Badge>
          </TableCell>
          <TableCell>{formatKstDate(feature.createdAt)}</TableCell>
          <TableCell>
            <PremiumFeatureRowAction
              premiumFeature={feature}
              onRefreshed={refresh}
            />
          </TableCell>
        </TableRow>
      )}
    />
  );
};

export { PremiumFeaturesTable };
