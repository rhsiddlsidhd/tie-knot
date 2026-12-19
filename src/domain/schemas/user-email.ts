import * as z from "zod";

const userEmailSchema = z.object({
  name: z.string(),
  phone: z
    .string()
    .regex(/^(01[016789])-\d{3,4}-\d{4}$/, "유효한 전화번호가 아닙니다."),
});

export { userEmailSchema };
