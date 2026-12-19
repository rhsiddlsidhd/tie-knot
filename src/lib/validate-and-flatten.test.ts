import { expect, it } from "vitest";
import * as z from "zod";
import { validateAndFlatten } from "./validate-and-flatten";

it("검증에 실패하면 필드별로 오류 문구를 모은다", () => {
  const nameSchema = z.object({ name: z.string().min(2, "두 글자 이상") });
  expect(validateAndFlatten(nameSchema, { name: "가" })).toEqual({
    success: false,
    error: { name: ["두 글자 이상"] },
  });
});
