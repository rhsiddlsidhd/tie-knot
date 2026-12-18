import * as z from "zod";
import {
  ADMIN_REVIEW_SORT_KEYS,
  REVIEW_RATING_MAX,
  REVIEW_RATING_MIN,
} from "@/domain/review";
import { emptyToUndefined, offsetListRequestSchema } from "./offset-list";

const adminReviewListRequestSchema = offsetListRequestSchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(ADMIN_REVIEW_SORT_KEYS).optional(),
  ),
  rating: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number()
      .int()
      .min(REVIEW_RATING_MIN)
      .max(REVIEW_RATING_MAX)
      .optional(),
  ),
});

type AdminReviewListRequest = z.infer<typeof adminReviewListRequestSchema>;

export { adminReviewListRequestSchema, type AdminReviewListRequest };
