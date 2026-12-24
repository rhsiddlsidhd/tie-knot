import * as z from "zod";
import {
  FEATURE_PRODUCT_BINDING_SORT_KEYS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTERS,
} from "@/domain/premium-feature";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const featureProductBindingListQuerySchema = offsetListQuerySchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(FEATURE_PRODUCT_BINDING_SORT_KEYS).optional(),
  ),
  attached: z.preprocess(
    emptyToUndefined,
    z.enum(FEATURE_PRODUCT_BINDING_STATUS_FILTERS).optional(),
  ),
});

type FeatureProductBindingListQuery = z.infer<
  typeof featureProductBindingListQuerySchema
>;

const safeParseFeatureProductBindingListQuery = (
  searchParams: Pick<URLSearchParams, "get">,
) =>
  validateAndFlatten(featureProductBindingListQuerySchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    attached: searchParams.get("attached"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  featureProductBindingListQuerySchema,
  safeParseFeatureProductBindingListQuery,
  type FeatureProductBindingListQuery,
};
