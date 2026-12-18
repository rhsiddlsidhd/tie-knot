import "server-only";
import { expect, it, vi } from "vitest";
import { createGuestbookAction } from "./create-guestbook-action";

vi.mock("@/server/data/guestbook", () => ({
  createGuestbookWithPasswordService: vi.fn(),
}));

it("방명록 비밀번호가 네 글자 미만이면 비밀번호 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("publicKey", "invitation");
  form.set("author", "하객");
  form.set("message", "축하합니다");
  form.set("password", "123");

  const result = await createGuestbookAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      category: "VALIDATION",
      fieldErrors: { password: [expect.any(String)] },
    },
  });
});
