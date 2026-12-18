import * as z from "zod";
import { passwordSchema } from "./password";

const passwordConfirmationSchema = z
  .object({
    token: z.string().min(1, "토큰이 필요합니다."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다.",
    path: ["confirmPassword"],
  });

export { passwordConfirmationSchema };
