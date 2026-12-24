import { Plus } from "lucide-react";
import { SWRConfig, type SWRConfigValue } from "swr";

import { verifySession } from "@/server/data/auth";
import { listAdminProducts } from "@/server/data/product";
import { deleteProductAction } from "@/server/actions/delete-product-action";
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
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { AdminDataTable } from "../_components/AdminDataTable";
import { PRODUCT_TABLE_COLUMNS } from "./_constants/tableColumns";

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
  const { initialKey, listSearchParams } = resolveOffsetListRequest(
    ADMIN_PRODUCTS_ENDPOINT,
    await searchParams,
    { columns: PRODUCT_TABLE_COLUMNS, filters },
  );
  const listInput = safeParseAdminProductListQuery(listSearchParams);
  // 검증에 실패한 쿼리는 cacheData 없이 넘겨 클라이언트 조회의 인라인 오류로 보여준다.
  // 목록 조회 실패는 그대로 던져 error.tsx가 처리한다.
  const swrConfig: SWRConfigValue = listInput.success
    ? {
        cacheData: {
          [initialKey]: await listAdminProducts(listInput.data),
        },
      }
    : {};

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.products.root]}
        description="등록된 템플릿 상품을 관리합니다."
        actions={
          <LinkButton href={ROUTES.admin.products.new}>
            <Plus className="mr-2 h-5 w-5" />
            상품 등록
          </LinkButton>
        }
      />
      <SWRConfig value={swrConfig}>
        <AdminDataTable<AdminProductListItem, AdminProductSortKey>
          endpoint={ADMIN_PRODUCTS_ENDPOINT}
          rowKey="_id"
          columns={PRODUCT_TABLE_COLUMNS}
          emptyMessage="등록된 상품이 없습니다"
          filters={filters}
          actions={{
            commands: [
              {
                kind: "link",
                key: "edit",
                label: "수정",
                href: ROUTES.admin.products.edit("{id}"),
              },
              {
                kind: "action",
                key: "delete",
                label: "휴지통으로 이동",
                confirm: {
                  title: "상품을 휴지통으로 이동",
                  description:
                    "휴지통으로 옮긴 상품은 판매 목록에서 사라지며 휴지통에서 복구할 수 있습니다.",
                  fields: [{ key: "title", label: "상품명" }],
                },
                action: deleteProductAction,
              },
            ],
          }}
          search={{
            label: "상품명 또는 카테고리 검색",
            placeholder: "상품명 또는 카테고리를 입력하세요.",
          }}
        />
      </SWRConfig>
    </div>
  );
};

export default ProductsPage;
