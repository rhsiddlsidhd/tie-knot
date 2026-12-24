import { describe, expect, it } from "vitest";
import {
  safeParseGuestbookFormData,
  guestbookEntryResponseSchema,
} from "./guestbook";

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

describe("safeParseGuestbookFormData", () => {
  it("비밀글 스위치가 켜진 값(on)이면 비밀글로 해석한다", () => {
    const result = safeParseGuestbookFormData(
      buildFormData({ isPrivate: "on" }),
    );

    expect(result).toMatchObject({ success: true, data: { isPrivate: true } });
  });

  it("비밀글 값이 없으면 공개글로 해석한다", () => {
    const result = safeParseGuestbookFormData(buildFormData());

    expect(result).toMatchObject({ success: true, data: { isPrivate: false } });
  });
});

it("방명록 응답에 비밀번호가 노출되면 거부한다", () => {
  const entry = {
    _id: "g1",
    author: "하객",
    message: "축하합니다",
    isPrivate: false,
    createdAt: "2026-01-01T00:00:00Z",
  };
  expect(guestbookEntryResponseSchema.safeParse(entry).success).toBe(true);
  expect(
    guestbookEntryResponseSchema.safeParse({ ...entry, password: "1234" })
      .success,
  ).toBe(false);
});
