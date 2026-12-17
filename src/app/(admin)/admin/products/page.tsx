export const dynamic = "force-dynamic";

import { Plus } from "lucide-react";

import { verifySession } from "@/services/auth";
import { ROUTES } from "@/core/domain/routes";
import { LinkButton } from "@/ui/components/molecules/LinkButton";
import { ListPage } from "@/ui/components/templates/ListPage";
import { AdminProductsTable } from "./_components/AdminProductsTable";
import { ProductListView } from "./_components/ProductListView";

const ProductsPage = async () => {
  await verifySession("ADMIN");

  const table = <AdminProductsTable />;
  return (
    <ProductListView
      active={
        <ListPage
          title="상품 목록"
          description="등록된 템플릿 상품을 관리합니다."
        >
          <div className="flex gap-2">
            <LinkButton href={`${ROUTES.admin.products.root}?softDeleted=true`}>
              휴지통
            </LinkButton>
            <LinkButton href={ROUTES.admin.products.new}>
              <Plus className="mr-2 h-5 w-5" />
              상품 등록
            </LinkButton>
          </div>
          {table}
        </ListPage>
      }
      trash={
        <ListPage title="휴지통" description="삭제된 상품을 조회하고 복구합니다.">
          <div className="flex gap-2">
            <LinkButton variant="outline" href={ROUTES.admin.products.root}>
              상품 목록
            </LinkButton>
          </div>
          {table}
        </ListPage>
      }
    />
  );
};

export default ProductsPage;
