import { Plus, Trash2 } from "lucide-react";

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
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { AdminDataTable } from "../_components/AdminDataTable";
import { PRODUCT_TABLE_ACTIONS } from "./_constants/table-actions";
import { PRODUCT_TABLE_COLUMNS } from "./_constants/table-columns";

const ADMIN_PRODUCTS_ENDPOINT = "/api/admin/products";

const ProductsPage = async () => {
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
  const productList = await listAdminProducts({});

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={ADMIN_PAGE_TITLE_BY_HREF[ROUTES.admin.products.root]}
        description="등록된 템플릿 상품을 관리합니다."
        actions={
          <>
            <LinkButton variant="outline" href={ROUTES.admin.deletedProducts}>
              <Trash2 className="mr-2 h-5 w-5" />
              휴지통
            </LinkButton>
            <LinkButton href={ROUTES.admin.products.new}>
              <Plus className="mr-2 h-5 w-5" />
              상품 등록
            </LinkButton>
          </>
        }
      />
      <AdminDataTable<AdminProductListItem, AdminProductSortKey>
        endpoint={ADMIN_PRODUCTS_ENDPOINT}
        initialList={productList}
        columns={PRODUCT_TABLE_COLUMNS}
        filters={filters}
        actions={PRODUCT_TABLE_ACTIONS}
        search={{
          label: "상품명 또는 카테고리 검색",
          placeholder: "상품명 또는 카테고리를 입력하세요.",
        }}
      />
    </div>
  );
};

export default ProductsPage;
