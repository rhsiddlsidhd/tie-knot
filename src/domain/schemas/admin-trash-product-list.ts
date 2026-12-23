import * as z from "zod";
import { ADMIN_TRASH_PRODUCT_SORT_KEYS } from "@/domain/product";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const adminTrashProductListRequestSchema = offsetListQuerySchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_TRASH_PRODUCT_SORT_KEYS).optional(),
  ),
});

type AdminTrashProductListRequest = z.infer<
  typeof adminTrashProductListRequestSchema
>;

const parseAdminTrashProductListQuery = (
  searchParams: Pick<URLSearchParams, "get">,
) =>
  validateAndFlatten(adminTrashProductListRequestSchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  adminTrashProductListRequestSchema,
  parseAdminTrashProductListQuery,
  type AdminTrashProductListRequest,
};
