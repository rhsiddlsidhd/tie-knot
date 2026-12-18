import "server-only";
import { geocodeAddress } from "@/server/integrations/kakao/geocode-address";

const resolveAddress = (address: string) => geocodeAddress(address);

export { resolveAddress };
