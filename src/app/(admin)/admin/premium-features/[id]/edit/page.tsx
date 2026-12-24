import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { verifySession } from "@/server/data/auth";
import { listPremiumFeaturesByIds } from "@/server/data/premium-feature";
import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/atoms/LinkButton";
import { AdminPageHeader } from "../../../_components/AdminPageHeader";
import { FormSectionCard } from "../../../_components/FormSectionCard";
import { PremiumFeatureEditForm } from "./_components/PremiumFeatureEditForm";

const PremiumFeatureEditPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  await verifySession("ADMIN");

  const { id } = await params;
  const [premiumFeature] = await listPremiumFeaturesByIds([id]);
  if (!premiumFeature) notFound();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="프리미엄 기능 수정"
        description="프리미엄 기능 정보를 수정합니다."
        actions={
          <>
            <LinkButton
              variant="ghost"
              size="sm"
              href={ROUTES.admin.premiumFeatures.root}
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              기능 목록
            </LinkButton>
            <LinkButton
              variant="outline"
              size="sm"
              href={ROUTES.admin.premiumFeatures.products(premiumFeature.id)}
            >
              연결 상품
            </LinkButton>
          </>
        }
      />

      <FormSectionCard title="기능 정보">
        <PremiumFeatureEditForm premiumFeature={premiumFeature} />
      </FormSectionCard>
    </div>
  );
};

export default PremiumFeatureEditPage;
