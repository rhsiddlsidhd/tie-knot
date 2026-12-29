import "server-only";
import { expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { createGuestbookAction } from "./create-guestbook-action";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/guestbook", () => ({
  createGuestbookEntry: vi.fn(),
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
      status: 400,
      errors: { password: [expect.any(String)] },
    },
  });
});

it("방명록을 작성하면 발행된 초대장 화면을 다시 만든다", async () => {
  const form = new FormData();
  form.set("publicKey", "public-key-1");
  form.set("author", "하객");
  form.set("message", "축하합니다");
  form.set("password", "1234");

  const result = await createGuestbookAction(null, form);

  expect(result).toMatchObject({ success: true });
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(
    "/invitations/public-key-1",
  );
});
