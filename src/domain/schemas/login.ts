import * as z from "zod";
import { passwordSchema } from "./password";

const loginSchema = z.object({
  email: z.email("이메일 형식이 올바르지 않습니다."),
  password: passwordSchema,
  remember: z.boolean(),
});

export { loginSchema };
