export const dynamic = "force-dynamic";

import { verifySession } from "@/server/data/auth";
import { AdminPageHeader } from "../../_components/AdminPageHeader";
import { PRODUCT_FORM_PAGE_LINKS } from "../_constants/page-links";
import { ProductRegistrationForm } from "./_components/ProductRegistrationForm";

export default async function NewProductPage() {
  await verifySession("ADMIN");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="상품 등록"
        description="새로운 템플릿 상품을 등록합니다."
        links={PRODUCT_FORM_PAGE_LINKS}
      />

      <ProductRegistrationForm />
    </div>
  );
}
