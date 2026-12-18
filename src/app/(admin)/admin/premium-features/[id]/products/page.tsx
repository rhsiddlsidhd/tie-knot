export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { FeatureProductBindingTable } from "./_components/FeatureProductBindingTable";
import { getPremiumFeatureService } from "@/server/data/premium-feature";
import { verifySession } from "@/server/data/auth";
import { ROUTES } from "@/domain/route";
import { LinkButton } from "@/ui/components/molecules/LinkButton";
import { ListPage } from "@/ui/components/templates/ListPage";

const FeatureProductsPage = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}) => {
  await verifySession("ADMIN");

  const { id } = await params;
  const [feature] = await getPremiumFeatureService([id]);
  if (!feature) notFound();

  return (
    <ListPage
      title={`"${feature.label}" 연결 상품`}
      description="체크하면 바로 반영됩니다. 프리미엄 상품만 목록에 표시됩니다."
      actions={
        <LinkButton
          variant="ghost"
          size="sm"
          href={ROUTES.admin.premiumFeatures.root}
        >
          <ArrowLeft className="mr-1 h-4 w-4" />
          기능 목록
        </LinkButton>
      }
    >
      <FeatureProductBindingTable featureId={id} />
    </ListPage>
  );
};

export default FeatureProductsPage;
