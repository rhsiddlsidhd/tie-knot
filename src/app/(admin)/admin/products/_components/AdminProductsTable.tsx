"use client";

import { FilterSelect } from "@/ui/components/molecules/FilterSelect";
import { DataTable } from "@/ui/components/organisms/DataTable";
import { useOffsetList } from "@/ui/hooks/useOffsetList";
import type { AdminProductSortKey, Product } from "@/core/domain/product";
import {
  ADMIN_PRODUCT_SOFT_DELETED_VALUES,
  ADMIN_PRODUCT_SORT_KEYS,
  ADMIN_PRODUCT_TYPE_FILTERS,
  EDITABLE_PRODUCT_STATUSES,
} from "@/core/domain/product";
import { PRODUCT_EMPTY_MESSAGES } from "../_constants/emptyMessages";
import {
  STATUS_FILTER_OPTIONS,
  TYPE_FILTER_OPTIONS,
} from "../_constants/filterOptions";
import {
  ACTIVE_PRODUCT_TABLE_COLUMNS,
  TRASH_PRODUCT_TABLE_COLUMNS,
} from "../_constants/tableColumns";
import { ProductTableRow } from "./ProductTableRow";

const AdminProductsTable = () => {
  const table = useOffsetList<
    Product,
    AdminProductSortKey,
    {
      softDeleted: typeof ADMIN_PRODUCT_SOFT_DELETED_VALUES;
      status: typeof EDITABLE_PRODUCT_STATUSES;
      type: typeof ADMIN_PRODUCT_TYPE_FILTERS;
    }
  >({
    endpoint: "/api/admin/products",
    sortKeys: ADMIN_PRODUCT_SORT_KEYS,
    params: {
      softDeleted: ADMIN_PRODUCT_SOFT_DELETED_VALUES,
      status: EDITABLE_PRODUCT_STATUSES,
      type: ADMIN_PRODUCT_TYPE_FILTERS,
    },
  });

  const refresh = () => {
    void table.mutate();
  };

  const isDelete = table.params.softDeleted === "true";

  return (
    <DataTable
      list={table}
      columns={
        isDelete ? TRASH_PRODUCT_TABLE_COLUMNS : ACTIVE_PRODUCT_TABLE_COLUMNS
      }
      filters={
        !isDelete && (
          <>
            <FilterSelect
              ariaLabel="상태 필터"
              allOptionLabel="전체 상태"
              options={STATUS_FILTER_OPTIONS}
              value={table.params.status}
              onValueChange={(value) => table.setParam("status", value)}
            />
            <FilterSelect
              ariaLabel="타입 필터"
              allOptionLabel="전체 타입"
              options={TYPE_FILTER_OPTIONS}
              value={table.params.type}
              onValueChange={(value) => table.setParam("type", value)}
            />
          </>
        )
      }
      search={{ label: "상품 검색", placeholder: "상품명, 카테고리" }}
      emptyDescription={
        isDelete ? PRODUCT_EMPTY_MESSAGES.trash : PRODUCT_EMPTY_MESSAGES.active
      }
      // 휴지통은 필터가 아니라 보기 전환이고, 휴지통에서는 필터를 숨긴다.
      isFiltered={
        !isDelete &&
        (table.params.status !== null || table.params.type !== null)
      }
      renderRow={(product) => (
        <ProductTableRow
          key={product._id}
          product={product}
          softDeleted={isDelete}
          onRefreshed={refresh}
        />
      )}
    />
  );
};

export { AdminProductsTable };
