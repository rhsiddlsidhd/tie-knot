import "server-only";
import { expect, it, vi } from "vitest";
import { AppError } from "@/domain/error";
import { createUploadSignatureForCurrentUser } from "./upload";

vi.mock("./auth", () => ({
  requireAuth: vi
    .fn()
    .mockRejectedValue(new AppError("UNAUTHENTICATED", "로그인이 필요합니다.")),
}));

it("로그인하지 않은 사용자가 폴더를 생략해도 인증 오류가 우선한다", async () => {
  await expect(
    createUploadSignatureForCurrentUser(undefined),
  ).rejects.toMatchObject({ category: "UNAUTHENTICATED" });
});
