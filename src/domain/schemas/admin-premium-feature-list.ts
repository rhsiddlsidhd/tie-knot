import * as z from "zod";
import {
  ADMIN_PREMIUM_FEATURE_SORT_KEYS,
  ADMIN_PREMIUM_FEATURE_STATUS_FILTERS,
} from "@/domain/premium-feature";
import { emptyToUndefined, offsetListRequestSchema } from "./offset-list";

const adminPremiumFeatureListRequestSchema = offsetListRequestSchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_PREMIUM_FEATURE_SORT_KEYS).optional(),
  ),
  status: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_PREMIUM_FEATURE_STATUS_FILTERS).optional(),
  ),
});

type AdminPremiumFeatureListRequest = z.infer<
  typeof adminPremiumFeatureListRequestSchema
>;

export {
  adminPremiumFeatureListRequestSchema,
  type AdminPremiumFeatureListRequest,
};
