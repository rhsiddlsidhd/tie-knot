import * as z from "zod";
import {
  ADMIN_PRODUCT_SORT_KEYS,
  EDITABLE_PRODUCT_STATUSES,
} from "@/domain/product";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const adminProductListQuerySchema = offsetListQuerySchema.extend({
  status: z.preprocess(
    emptyToUndefined,
    z.enum(EDITABLE_PRODUCT_STATUSES).optional(),
  ),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_PRODUCT_SORT_KEYS).optional(),
  ),
});

type AdminProductListQuery = z.infer<typeof adminProductListQuerySchema>;

const safeParseAdminProductListQuery = (
  searchParams: Pick<URLSearchParams, "get">,
) =>
  validateAndFlatten(adminProductListQuerySchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    status: searchParams.get("status"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  adminProductListQuerySchema,
  safeParseAdminProductListQuery,
  type AdminProductListQuery,
};
