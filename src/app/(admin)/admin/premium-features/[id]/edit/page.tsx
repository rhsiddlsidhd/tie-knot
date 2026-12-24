import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { verifySession } from "@/server/data/auth";
import { listPremiumFeaturesByIds } from "@/server/data/premium-feature";
import { ROUTES } from "@/domain/route";
import {
  AdminPageHeader,
  type AdminPageHeaderLink,
} from "../../../_components/AdminPageHeader";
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

  // 기능 id가 들어가는 경로라 상수로 두지 못하고 여기서 만든다.
  const links: readonly AdminPageHeaderLink[] = [
    {
      label: "기능 목록",
      href: ROUTES.admin.premiumFeatures.root,
      icon: ArrowLeft,
      variant: "ghost",
    },
    {
      label: "연결 상품",
      href: ROUTES.admin.premiumFeatures.products(premiumFeature.id),
      variant: "outline",
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="프리미엄 기능 수정"
        description="프리미엄 기능 정보를 수정합니다."
        links={links}
      />

      <FormSectionCard title="기능 정보">
        <PremiumFeatureEditForm premiumFeature={premiumFeature} />
      </FormSectionCard>
    </div>
  );
};

export default PremiumFeatureEditPage;
