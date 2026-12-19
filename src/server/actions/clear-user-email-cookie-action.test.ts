import "server-only";
import { expect, it, vi } from "vitest";
import { clearUserEmailCookieAction } from "./clear-user-email-cookie-action";

vi.mock("@/server/data/auth", () => ({
  clearUserEmailCookieService: vi
    .fn()
    .mockRejectedValue(new Error("cookie-store-error")),
}));

it("쿠키 삭제가 실패하면 내부 오류의 상세 내용을 숨긴다", async () => {
  const result = await clearUserEmailCookieAction();
  expect(result).toMatchObject({
    success: false,
    error: { category: "INTERNAL", message: expect.any(String) },
  });
  expect(JSON.stringify(result)).not.toContain("cookie-store-error");
});
