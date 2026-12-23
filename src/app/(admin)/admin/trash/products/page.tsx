import { SWRConfig, type SWRConfigValue } from "swr";

import { verifySession } from "@/server/data/auth";
import { listAdminTrashProducts } from "@/server/data/product";
import { restoreProductAction } from "@/server/actions/restore-product-action";
import { permanentlyDeleteProductAction } from "@/server/actions/permanently-delete-product-action";
import { ADMIN_PAGE_TITLE_BY_HREF } from "@/domain/navigation";
import type {
  AdminProductListItem,
  AdminTrashProductSortKey,
} from "@/domain/product";
import { ROUTES } from "@/domain/route";
import { parseAdminTrashProductListQuery } from "@/domain/schemas/admin-trash-product-list";
import {
  buildOffsetListKey,
  buildOffsetListSearchParams,
  getSortKeys,
  parseOffsetListQuery,
} from "@/lib/offset-list-query";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminDataTable } from "../../_components/AdminDataTable";
import { TRASH_PRODUCT_TABLE_COLUMNS } from "./_constants/tableColumns";

const ADMIN_TRASH_PRODUCTS_ENDPOINT = "/api/admin/trash/products";

const TrashProductsPage = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  await verifySession("ADMIN");
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    const firstValue = Array.isArray(value) ? value[0] : value;
    if (firstValue !== undefined) params.set(name, firstValue);
  }
  const query = parseOffsetListQuery(params, {
    sortKeys: getSortKeys(TRASH_PRODUCT_TABLE_COLUMNS),
  });
  const initialKey = buildOffsetListKey(ADMIN_TRASH_PRODUCTS_ENDPOINT, query);
  const listInput = parseAdminTrashProductListQuery(
    buildOffsetListSearchParams(ADMIN_TRASH_PRODUCTS_ENDPOINT, query),
  );
  // 검증에 실패한 쿼리는 cacheData 없이 넘겨 클라이언트 조회의 인라인 오류로 보여준다.
  // 목록 조회 실패는 그대로 던져 error.tsx가 처리한다.
  const swrConfig: SWRConfigValue = listInput.success
    ? {
        cacheData: {
          [initialKey]: await listAdminTrashProducts(listInput.data),
        },
      }
    : {};

  return (
    <ListPage
      title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.trash.root]}
      description="삭제한 상품을 복구하거나 영구 삭제합니다. 영구 삭제한 상품은 되돌릴 수 없습니다."
    >
      <SWRConfig value={swrConfig}>
        <AdminDataTable<AdminProductListItem, AdminTrashProductSortKey>
          endpoint={ADMIN_TRASH_PRODUCTS_ENDPOINT}
          rowKey="_id"
          columns={TRASH_PRODUCT_TABLE_COLUMNS}
          emptyMessage="삭제된 상품이 없습니다"
          actions={{
            commands: [
              {
                kind: "action",
                key: "restore",
                label: "복구",
                confirm: {
                  title: "상품 복구",
                  description:
                    "복구한 상품은 판매중 상태로 상품 목록에 돌아갑니다.",
                  fields: [{ key: "title", label: "상품명" }],
                },
                action: restoreProductAction,
              },
              {
                kind: "action",
                key: "permanent-delete",
                label: "영구 삭제",
                confirm: {
                  title: "상품 영구 삭제",
                  description:
                    "이미지를 포함한 상품의 모든 데이터를 지웁니다. 영구 삭제한 상품은 복구할 수 없습니다.",
                  typedField: { key: "title", label: "상품명" },
                },
                action: permanentlyDeleteProductAction,
              },
            ],
          }}
          search={{
            label: "상품명 또는 카테고리 검색",
            placeholder: "상품명 또는 카테고리를 입력하세요.",
          }}
        />
      </SWRConfig>
    </ListPage>
  );
};

export default TrashProductsPage;
