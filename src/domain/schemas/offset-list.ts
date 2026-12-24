import * as z from "zod";
import { MAX_PAGE_SIZE } from "@/domain/cursor";
import { searchTermSchema } from "./product-search";

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null ? undefined : value;

const pageSchema = z.coerce.number().int().min(1);
const limitSchema = z.coerce.number().int().min(1).max(MAX_PAGE_SIZE);
const directionSchema = z.enum(["asc", "desc"]);

const offsetListQuerySchema = z.object({
  page: z.preprocess(emptyToUndefined, pageSchema.optional()),
  limit: z.preprocess(emptyToUndefined, limitSchema.optional()),
  q: z.preprocess(emptyToUndefined, searchTermSchema),
  direction: z.preprocess(emptyToUndefined, directionSchema.optional()),
});

export { emptyToUndefined, offsetListQuerySchema };
