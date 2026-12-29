import "server-only";
import { expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { deleteGuestbookAction } from "./delete-guestbook-action";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/guestbook", () => ({
  deleteGuestbookEntry: vi.fn(),
}));

it("삭제할 게시글 ID가 없으면 해당 필드 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("publicKey", "invitation");
  form.set("password", "1234");

  const result = await deleteGuestbookAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      status: 400,
      errors: { guestbookId: [expect.any(String)] },
    },
  });
});

it("방명록을 삭제하면 발행된 초대장 화면을 다시 만든다", async () => {
  const form = new FormData();
  form.set("publicKey", "public-key-1");
  form.set("guestbookId", "64b000000000000000000001");
  form.set("password", "1234");

  const result = await deleteGuestbookAction(null, form);

  expect(result).toMatchObject({ success: true });
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith(
    "/invitations/public-key-1",
  );
});
