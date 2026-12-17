export const dynamic = "force-dynamic";

import { Plus } from "lucide-react";

import { verifySession } from "@/services/auth";
import { NAVIGATION_LABEL_BY_HREF } from "@/core/domain/navigation";
import { ROUTES } from "@/core/domain/routes";
import { LinkButton } from "@/ui/components/molecules/LinkButton";
import { ListPage } from "@/ui/components/templates/ListPage";
import { PremiumFeaturesTable } from "./_components/PremiumFeaturesTable";

const PremiumFeaturesPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage
      title={NAVIGATION_LABEL_BY_HREF[ROUTES.admin.premiumFeatures.root]}
      description="상품에 추가할 수 있는 유료 기능을 관리합니다."
      actions={
        <LinkButton href={ROUTES.admin.premiumFeatures.new}>
          <Plus className="mr-2 h-5 w-5" />
          기능 등록
        </LinkButton>
      }
    >
      <PremiumFeaturesTable />
    </ListPage>
  );
};

export default PremiumFeaturesPage;
