import { notFound } from "next/navigation";

import { verifySession } from "@/server/data/auth";
import { findAdminProduct } from "@/server/data/product";
import { AdminPageHeader } from "../../../_components/AdminPageHeader";
import { PRODUCT_FORM_PAGE_LINKS } from "../../_constants/page-links";
import { ProductEditForm } from "./_components/ProductEditForm";

const ProductEditPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  await verifySession("ADMIN");

  const { id } = await params;
  const product = await findAdminProduct(id);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="상품 수정"
        description="상품 정보를 수정합니다."
        links={PRODUCT_FORM_PAGE_LINKS}
      />

      <ProductEditForm product={product} />
    </div>
  );
};

export default ProductEditPage;
