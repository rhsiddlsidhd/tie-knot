export const dynamic = "force-dynamic";

import { verifySession } from "@/server/data/auth";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";
import { TypographyMuted } from "@/ui/components/atoms/TypographyMuted";
import { SettingsTabs } from "./_components/SettingsTabs";

const SettingsPage = async () => {
  await verifySession("ADMIN");

  return (
    <div className="space-y-6">
      <TypographyMuted>
        mock UI만 구현 — 실제 사이트 설정 저장 기능은 아직 없습니다.
      </TypographyMuted>

      <TypographyH1 className="text-left text-3xl font-bold">설정</TypographyH1>

      <SettingsTabs />
    </div>
  );
};

export default SettingsPage;
