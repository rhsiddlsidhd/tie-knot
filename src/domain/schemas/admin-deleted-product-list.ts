import * as z from "zod";
import { ADMIN_DELETED_PRODUCT_SORT_KEYS } from "@/domain/product";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const adminDeletedProductListQuerySchema = offsetListQuerySchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_DELETED_PRODUCT_SORT_KEYS).optional(),
  ),
});

type AdminDeletedProductListQuery = z.infer<
  typeof adminDeletedProductListQuerySchema
>;

const safeParseAdminDeletedProductListQuery = (
  searchParams: Pick<URLSearchParams, "get">,
) =>
  validateAndFlatten(adminDeletedProductListQuerySchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  adminDeletedProductListQuerySchema,
  safeParseAdminDeletedProductListQuery,
  type AdminDeletedProductListQuery,
};
