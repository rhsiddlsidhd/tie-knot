import * as z from "zod";
import { ADMIN_USER_SORT_KEYS, USER_ROLES, USER_STATUSES } from "@/domain/user";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const adminUserListRequestSchema = offsetListQuerySchema.extend({
  role: z.preprocess(emptyToUndefined, z.enum(USER_ROLES).optional()),
  status: z.preprocess(emptyToUndefined, z.enum(USER_STATUSES).optional()),
  sort: z.preprocess(emptyToUndefined, z.enum(ADMIN_USER_SORT_KEYS).optional()),
});

type AdminUserListRequest = z.infer<typeof adminUserListRequestSchema>;

const parseAdminUserListQuery = (searchParams: Pick<URLSearchParams, "get">) =>
  validateAndFlatten(adminUserListRequestSchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    role: searchParams.get("role"),
    status: searchParams.get("status"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  adminUserListRequestSchema,
  parseAdminUserListQuery,
  type AdminUserListRequest,
};
