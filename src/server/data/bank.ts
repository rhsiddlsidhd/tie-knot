import "server-only";
import { fetchBanks } from "@/server/integrations/portone/fetch-banks";

const listBanks = () => fetchBanks();

export { listBanks };
