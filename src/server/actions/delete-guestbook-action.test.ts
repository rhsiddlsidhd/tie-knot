import "server-only";
import { expect, it, vi } from "vitest";
import { deleteGuestbookAction } from "./delete-guestbook-action";

vi.mock("@/server/data/guestbook", () => ({
  deleteGuestbookWithPasswordService: vi.fn(),
}));

it("삭제할 게시글 ID가 없으면 해당 필드 오류를 반환한다", async () => {
  const form = new FormData();
  form.set("publicKey", "invitation");
  form.set("password", "1234");

  const result = await deleteGuestbookAction(null, form);
  expect(result).toMatchObject({
    success: false,
    error: {
      category: "VALIDATION",
      fieldErrors: { guestbookId: [expect.any(String)] },
    },
  });
});
