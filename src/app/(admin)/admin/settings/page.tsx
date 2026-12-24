export const dynamic = "force-dynamic";

import { verifySession } from "@/server/data/auth";
import { AdminPageHeader } from "../_components/AdminPageHeader";
import { SettingsTabs } from "./_components/SettingsTabs";

const SettingsPage = async () => {
  await verifySession("ADMIN");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="설정"
        description="mock UI만 구현 — 실제 사이트 설정 저장 기능은 아직 없습니다."
      />

      <SettingsTabs />
    </div>
  );
};

export default SettingsPage;
