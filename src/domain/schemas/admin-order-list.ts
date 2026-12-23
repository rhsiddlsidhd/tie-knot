import * as z from "zod";
import { ADMIN_ORDER_SORT_KEYS, ORDER_STATUSES } from "@/domain/order";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const adminOrderListRequestSchema = offsetListQuerySchema.extend({
  status: z.preprocess(emptyToUndefined, z.enum(ORDER_STATUSES).optional()),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_ORDER_SORT_KEYS).optional(),
  ),
});

type AdminOrderListRequest = z.infer<typeof adminOrderListRequestSchema>;

const parseAdminOrderListQuery = (searchParams: Pick<URLSearchParams, "get">) =>
  validateAndFlatten(adminOrderListRequestSchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    status: searchParams.get("status"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  adminOrderListRequestSchema,
  parseAdminOrderListQuery,
  type AdminOrderListRequest,
};
