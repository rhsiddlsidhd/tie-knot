import * as z from "zod";
import { ADMIN_REVIEW_SORT_KEYS } from "@/domain/review";
import { validateAndFlatten } from "@/lib/validate-and-flatten";
import { emptyToUndefined, offsetListQuerySchema } from "./offset-list";

const adminReviewListRequestSchema = offsetListQuerySchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_REVIEW_SORT_KEYS).optional(),
  ),
});

type AdminReviewListRequest = z.infer<typeof adminReviewListRequestSchema>;

const parseAdminReviewListQuery = (
  searchParams: Pick<URLSearchParams, "get">,
) =>
  validateAndFlatten(adminReviewListRequestSchema, {
    page: searchParams.get("page"),
    limit: searchParams.get("limit"),
    q: searchParams.get("q"),
    sort: searchParams.get("sort"),
    direction: searchParams.get("direction"),
  });

export {
  adminReviewListRequestSchema,
  parseAdminReviewListQuery,
  type AdminReviewListRequest,
};
