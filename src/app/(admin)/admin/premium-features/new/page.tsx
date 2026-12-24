export const dynamic = "force-dynamic";

import { verifySession } from "@/server/data/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/ui/components/ui/card";
import { AdminPageHeader } from "../../_components/AdminPageHeader";
import { PREMIUM_FEATURE_FORM_PAGE_LINKS } from "../_constants/page-links";
import { PremiumFeatureRegistrationForm } from "./_components/PremiumFeatureRegistrationForm";

export default async function NewPremiumFeaturePage() {
  await verifySession("ADMIN");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="프리미엄 기능 등록"
        description="상품에 추가할 수 있는 새로운 유료 기능을 등록합니다."
        links={PREMIUM_FEATURE_FORM_PAGE_LINKS}
      />

      <Card>
        <CardHeader>
          <CardTitle>기능 정보</CardTitle>
          <CardDescription>
            프리미엄 기능의 기본 정보를 입력해주세요.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PremiumFeatureRegistrationForm />
        </CardContent>
      </Card>
    </div>
  );
}
