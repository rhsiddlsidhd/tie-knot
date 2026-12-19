import * as z from "zod";
import { ADMIN_ORDER_SORT_KEYS, ORDER_STATUSES } from "@/domain/order";
import { emptyToUndefined, offsetListRequestSchema } from "./offset-list";

const adminOrderListRequestSchema = offsetListRequestSchema.extend({
  status: z.preprocess(emptyToUndefined, z.enum(ORDER_STATUSES).optional()),
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_ORDER_SORT_KEYS).optional(),
  ),
});

type AdminOrderListRequest = z.infer<typeof adminOrderListRequestSchema>;

export { adminOrderListRequestSchema, type AdminOrderListRequest };
