import * as z from "zod";
import {
  FEATURE_PRODUCT_BINDING_SORT_KEYS,
  FEATURE_PRODUCT_BINDING_STATUS_FILTERS,
} from "@/domain/premium-feature";
import { emptyToUndefined, offsetListRequestSchema } from "./offset-list";

const featureProductBindingListRequestSchema = offsetListRequestSchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(FEATURE_PRODUCT_BINDING_SORT_KEYS).optional(),
  ),
  attached: z.preprocess(
    emptyToUndefined,
    z.enum(FEATURE_PRODUCT_BINDING_STATUS_FILTERS).optional(),
  ),
});

type FeatureProductBindingListRequest = z.infer<
  typeof featureProductBindingListRequestSchema
>;

export {
  featureProductBindingListRequestSchema,
  type FeatureProductBindingListRequest,
};
