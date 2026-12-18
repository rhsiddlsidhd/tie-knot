export const dynamic = "force-dynamic";

import { Plus } from "lucide-react";

import { verifySession } from "@/services/auth";
import { NAVIGATION_LABEL_BY_HREF } from "@/core/domain/navigation";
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
          title={NAVIGATION_LABEL_BY_HREF[ROUTES.admin.products.root]}
          description="등록된 템플릿 상품을 관리합니다."
          actions={
            <>
              <LinkButton
                href={`${ROUTES.admin.products.root}?softDeleted=true`}
              >
                휴지통
              </LinkButton>
              <LinkButton href={ROUTES.admin.products.new}>
                <Plus className="mr-2 h-5 w-5" />
                상품 등록
              </LinkButton>
            </>
          }
        >
          {table}
        </ListPage>
      }
      trash={
        <ListPage
          title="휴지통"
          description="삭제된 상품을 조회하고 복구합니다."
          actions={
            <LinkButton variant="outline" href={ROUTES.admin.products.root}>
              상품 목록
            </LinkButton>
          }
        >
          {table}
        </ListPage>
      }
    />
  );
};

export default ProductsPage;
