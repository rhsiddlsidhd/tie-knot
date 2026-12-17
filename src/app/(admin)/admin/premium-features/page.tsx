export const dynamic = "force-dynamic";

import Link from "next/link";
import { Plus } from "lucide-react";

import { verifySession } from "@/services/auth";
import { ROUTES } from "@/core/domain/routes";
import { Button } from "@/ui/components/ui/button";
import { ListPage } from "@/ui/components/templates/ListPage";
import { PremiumFeaturesTable } from "./_components/PremiumFeaturesTable";

const PremiumFeaturesPage = async () => {
  await verifySession("ADMIN");

  return (
    <ListPage
      title="프리미엄 기능 관리"
      description="상품에 추가할 수 있는 유료 기능을 관리합니다."
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button size="lg" asChild>
            <Link href={ROUTES.admin.premiumFeatures.new}>
              <Plus className="mr-2 h-5 w-5" />
              기능 등록
            </Link>
          </Button>
        </div>
        <PremiumFeaturesTable />
      </div>
    </ListPage>
  );
};

export default PremiumFeaturesPage;
