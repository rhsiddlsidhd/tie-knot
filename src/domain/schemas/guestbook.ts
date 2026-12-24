import * as z from "zod";
import { validateAndFlatten } from "@/lib/validate-and-flatten";

const guestbookSchema = z.object({
  publicKey: z.string().min(1, "청첩장 공개 키가 필요합니다"),
  author: z
    .string()
    .min(1, "작성자 이름을 입력해주세요")
    .max(20, "이름은 20자 이내로 입력해주세요"),
  password: z
    .string()
    .min(4, "비밀번호는 최소 4자 이상이어야 합니다")
    .max(20, "비밀번호는 20자 이내로 입력해주세요"),
  message: z
    .string()
    .min(1, "메시지를 입력해주세요")
    .max(500, "메시지는 500자 이내로 입력해주세요"),
  isPrivate: z.boolean(),
});

type CreateGuestbookInput = z.infer<typeof guestbookSchema>;

const deleteGuestbookSchema = guestbookSchema.pick({ password: true }).extend({
  guestbookId: z.string().min(1, "게시글 ID가 필요합니다."),
  publicKey: z.string().min(1, "청첩장 공개 키가 필요합니다."),
});

type DeleteGuestbookInput = z.infer<typeof deleteGuestbookSchema>;

// createGuestbook 실제 Server Action과 데모(로컬 상태) 작성 경로가 같은 FormData
// shape을 공유하므로, 파싱+검증을 여기 한 곳에 모아 두 경로가 어긋나지 않게 한다.
const safeParseGuestbookFormData = (formData: FormData) =>
  validateAndFlatten(guestbookSchema, {
    publicKey: formData.get("publicKey") as string,
    author: formData.get("author") as string,
    password: formData.get("password") as string,
    message: formData.get("message") as string,
    isPrivate: formData.get("isPrivate") === "on",
  });

// deleteGuestbook 실제 Server Action과 데모 삭제 경로가 같은 FormData shape을
// 공유하므로, 파싱+검증을 여기 한 곳에 모아 둔다.
const safeParseDeleteGuestbookFormData = (formData: FormData) =>
  validateAndFlatten(deleteGuestbookSchema, {
    password: formData.get("password") as string,
    guestbookId: formData.get("guestbookId") as string,
    publicKey: formData.get("publicKey") as string,
  });

const isoDateStringSchema = z.string().refine((v) => !isNaN(Date.parse(v)), {
  message: "ISO date string이 아님",
});

// password는 응답에 포함되지 않는다(getGuestbookService의 select 제외) — z.strictObject로 막아서
// 나중에 password 같은 필드가 실수로 다시 새면 파싱 단계에서 걸리게 한다.
// (.strict()는 Zod 4에서 deprecated, z.strictObject()가 공식 대체)
const guestbookEntryResponseSchema = z.strictObject({
  _id: z.string(),
  author: z.string(),
  message: z.string(),
  isPrivate: z.boolean(),
  createdAt: isoDateStringSchema,
});

const guestbookListPageResponseSchema = z.object({
  items: z.array(guestbookEntryResponseSchema),
  nextCursor: z.string().nullable(),
});

type GuestbookListResponse = z.infer<typeof guestbookListPageResponseSchema>;

export {
  guestbookSchema,
  deleteGuestbookSchema,
  safeParseGuestbookFormData,
  safeParseDeleteGuestbookFormData,
  type CreateGuestbookInput,
  type DeleteGuestbookInput,
  guestbookEntryResponseSchema,
  guestbookListPageResponseSchema,
  type GuestbookListResponse,
};
