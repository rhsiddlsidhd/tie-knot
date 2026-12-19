import "server-only";
import { expect, it } from "vitest";
import { GuestbookModel } from "./guestbook";

it("비공개 여부를 생략한 방명록 글은 공개로 설정된다", () => {
  expect(new GuestbookModel().isPrivate).toBe(false);
});
