import { existsSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { isMobileInvitationExpired } from "@/domain/mobile-invitation";
import { SAMPLE_THEME, sampleInvitation } from "./sampleInvitation";

it("샘플 초대장은 종료된 초대장으로 바뀌지 않는다", () => {
  expect(isMobileInvitationExpired(sampleInvitation.weddingDate)).toBe(false);
});

it("샘플 초대장의 테마와 기본 샘플 화면의 테마가 같다", () => {
  expect(sampleInvitation.theme).toBe(SAMPLE_THEME);
});

it.each([
  ...sampleInvitation.thumbnailImages,
  ...sampleInvitation.galleryImages,
])("샘플 사진 %s가 public 폴더에 있다", (image) => {
  expect(existsSync(path.join(process.cwd(), "public", image))).toBe(true);
});
