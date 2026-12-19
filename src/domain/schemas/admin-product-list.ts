import * as z from "zod";
import {
  ADMIN_PRODUCT_SORT_KEYS,
  ADMIN_PRODUCT_SOFT_DELETED_VALUES,
  ADMIN_PRODUCT_TYPE_FILTERS,
  EDITABLE_PRODUCT_STATUSES,
} from "@/domain/product";
import { emptyToUndefined, offsetListRequestSchema } from "./offset-list";

const adminProductListRequestSchema = offsetListRequestSchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_PRODUCT_SORT_KEYS).optional(),
  ),
  softDeleted: z.preprocess(
    emptyToUndefined,
    z
      .enum(ADMIN_PRODUCT_SOFT_DELETED_VALUES)
      .transform((value) => value === "true")
      .default(false),
  ),
  status: z.preprocess(
    emptyToUndefined,
    z.enum(EDITABLE_PRODUCT_STATUSES).optional(),
  ),
  type: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_PRODUCT_TYPE_FILTERS).optional(),
  ),
});

type AdminProductListRequest = z.infer<typeof adminProductListRequestSchema>;

export { adminProductListRequestSchema, type AdminProductListRequest };
