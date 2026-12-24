import * as z from "zod";
import {
  ADMIN_PREMIUM_FEATURE_SORT_KEYS,
  PREMIUM_FEATURE_STATUSES,
} from "@/domain/premium-feature";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const adminPremiumFeatureListQuerySchema = offsetListQuerySchema.extend({
  status: z.preprocess(
    emptyToUndefined,
    z.enum(PREMIUM_FEATURE_STATUSES).optional(),
  ),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_PREMIUM_FEATURE_SORT_KEYS).optional(),
  ),
});

type AdminPremiumFeatureListQuery = z.infer<
  typeof adminPremiumFeatureListQuerySchema
>;

const safeParseAdminPremiumFeatureListQuery = (
  searchParams: Pick<URLSearchParams, "get">,
) =>
  validateAndFlatten(adminPremiumFeatureListQuerySchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    status: searchParams.get("status"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  adminPremiumFeatureListQuerySchema,
  safeParseAdminPremiumFeatureListQuery,
  type AdminPremiumFeatureListQuery,
};
