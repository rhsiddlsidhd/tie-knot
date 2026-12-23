import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { verifySession } from "@/server/data/auth";
import { findAdminProduct } from "@/server/data/product";
import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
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
      <div className="flex items-center gap-4">
        <LinkButton variant="ghost" size="sm" href={ROUTES.admin.products.root}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          상품 목록
        </LinkButton>
        <div>
          <TypographyH1 className="mb-2 text-left text-3xl font-bold">
            상품 수정
          </TypographyH1>
          <TypographyMuted>상품 정보를 수정합니다.</TypographyMuted>
        </div>
      </div>

      <ProductEditForm product={product} />
    </div>
  );
};

export default ProductEditPage;
