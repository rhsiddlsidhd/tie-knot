import { describe, expect, it } from "vitest";
import { parseGuestbookFormData } from "./guestbook.schema";

const buildFormData = (overrides: Record<string, string> = {}) => {
  const formData = new FormData();
  const fields = {
    publicKey: "invitation-key",
    author: "하객1",
    password: "1234",
    message: "축하합니다",
    ...overrides,
  };
  Object.entries(fields).forEach(([key, value]) => formData.set(key, value));
  return formData;
};

describe("parseGuestbookFormData", () => {
  it("비밀글 스위치가 켜진 값(on)이면 비밀글로 해석한다", () => {
    const result = parseGuestbookFormData(buildFormData({ isPrivate: "on" }));

    expect(result).toMatchObject({ success: true, data: { isPrivate: true } });
  });

  it("비밀글 값이 없으면 공개글로 해석한다", () => {
    const result = parseGuestbookFormData(buildFormData());

    expect(result).toMatchObject({ success: true, data: { isPrivate: false } });
  });
});
