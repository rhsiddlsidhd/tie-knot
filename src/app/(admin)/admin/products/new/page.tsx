export const dynamic = "force-dynamic";

import { getSelectablePremiumFeatureService } from "@/server/data/premium-feature";
import { verifySession } from "@/server/data/auth";
import { ROUTES } from "@/domain/route";
import { Button } from "@/ui/components/ui/button";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ProductRegistrationForm } from "./_components/ProductRegistrationForm";

export default async function NewProductPage() {
  await verifySession("ADMIN");

  const premiumFeatures = await getSelectablePremiumFeatureService();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={ROUTES.admin.products.root}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <TypographyH1 className="mb-2 text-left text-3xl font-bold">
            상품 등록
          </TypographyH1>
          <TypographyMuted>새로운 템플릿 상품을 등록합니다.</TypographyMuted>
        </div>
      </div>

      <ProductRegistrationForm premiumFeatures={premiumFeatures} />
    </div>
  );
}
