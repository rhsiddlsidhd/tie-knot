import { redirect } from "next/navigation";
import { SWRConfig } from "swr";

import { verifySession } from "@/server/data/auth";
import { listAdminProducts } from "@/server/data/product";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import {
  EDITABLE_PRODUCT_STATUSES,
  PRODUCT_STATUS_LABELS,
  type AdminProductListItem,
  type AdminProductSortKey,
} from "@/domain/product";
import { ROUTES } from "@/domain/route";
import { safeParseAdminProductListQuery } from "@/domain/schemas/admin-product-list";
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { AdminDataTable } from "../_components/AdminDataTable";
import { PRODUCT_PAGE_LINKS } from "./_constants/page-links";
import { PRODUCT_TABLE_ACTIONS } from "./_constants/table-actions";
import { PRODUCT_TABLE_COLUMNS } from "./_constants/table-columns";

const ADMIN_PRODUCTS_ENDPOINT = "/api/admin/products";

const ProductsPage = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const filters = [
    {
      param: "status",
      label: "상태",
      options: EDITABLE_PRODUCT_STATUSES.map((status) => ({
        value: status,
        label: PRODUCT_STATUS_LABELS[status],
      })),
    },
  ];
  const { listKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_PRODUCTS_ENDPOINT,
    await searchParams,
    { columns: PRODUCT_TABLE_COLUMNS, filters },
  );
  const productListQueryResult =
    safeParseAdminProductListQuery(listSearchParams);
  if (!productListQueryResult.success) redirect(ROUTES.admin.products.root);
  const productList = await listAdminProducts(productListQueryResult.data);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.products.root]}
        description="등록된 템플릿 상품을 관리합니다."
        links={PRODUCT_PAGE_LINKS}
      />
      <SWRConfig value={{ fallback: { [listKey]: productList } }}>
        <AdminDataTable<AdminProductListItem, AdminProductSortKey>
          endpoint={ADMIN_PRODUCTS_ENDPOINT}
          columns={PRODUCT_TABLE_COLUMNS}
          filters={filters}
          actions={PRODUCT_TABLE_ACTIONS}
          searchField={{
            label: "상품명 또는 카테고리 검색",
            placeholder: "상품명 또는 카테고리를 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default ProductsPage;
