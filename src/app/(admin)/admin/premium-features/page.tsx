export const dynamic = "force-dynamic";

import { verifySession } from "@/services/auth";
import { PremiumFeaturesTable } from "./_components/PremiumFeaturesTable";

const PremiumFeaturesPage = async () => {
  await verifySession("ADMIN");

  return <PremiumFeaturesTable />;
};

export default PremiumFeaturesPage;
