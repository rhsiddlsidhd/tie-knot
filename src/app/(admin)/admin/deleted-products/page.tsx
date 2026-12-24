import { redirect } from "next/navigation";
import { SWRConfig } from "swr";

import { verifySession } from "@/server/data/auth";
import { listAdminDeletedProducts } from "@/server/data/product";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import type {
  AdminProductListItem,
  AdminDeletedProductSortKey,
} from "@/domain/product";
import { ROUTES } from "@/domain/route";
import { safeParseAdminDeletedProductListQuery } from "@/domain/schemas/admin-deleted-product-list";
import { resolveOffsetListRequest } from "@/lib/offset-list-query";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { AdminDataTable } from "../_components/AdminDataTable";
import { DELETED_PRODUCT_PAGE_LINKS } from "./_constants/page-links";
import { DELETED_PRODUCT_TABLE_ACTIONS } from "./_constants/table-actions";
import { DELETED_PRODUCT_TABLE_COLUMNS } from "./_constants/table-columns";

const ADMIN_DELETED_PRODUCTS_ENDPOINT = "/api/admin/deleted-products";

const DeletedProductsPage = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const { listKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_DELETED_PRODUCTS_ENDPOINT,
    await searchParams,
    { columns: DELETED_PRODUCT_TABLE_COLUMNS },
  );
  const deletedProductListQueryResult =
    safeParseAdminDeletedProductListQuery(listSearchParams);
  if (!deletedProductListQueryResult.success)
    redirect(ROUTES.admin.deletedProducts);
  const deletedProductList = await listAdminDeletedProducts(
    deletedProductListQueryResult.data,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.deletedProducts]}
        description="삭제한 상품을 복구하거나 영구 삭제합니다. 영구 삭제한 상품은 되돌릴 수 없습니다."
        links={DELETED_PRODUCT_PAGE_LINKS}
      />
      <SWRConfig value={{ fallback: { [listKey]: deletedProductList } }}>
        <AdminDataTable<AdminProductListItem, AdminDeletedProductSortKey>
          endpoint={ADMIN_DELETED_PRODUCTS_ENDPOINT}
          columns={DELETED_PRODUCT_TABLE_COLUMNS}
          actions={DELETED_PRODUCT_TABLE_ACTIONS}
          searchField={{
            label: "상품명 또는 카테고리 검색",
            placeholder: "상품명 또는 카테고리를 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default DeletedProductsPage;
