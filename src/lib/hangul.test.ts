import { expect, it } from "vitest";

import { getChosung, isChosungOnly } from "./hangul";

it("한글 음절만 초성으로 바꾸고 공백과 숫자는 보존한다", () => {
  expect(getChosung("첫돌 1")).toBe("ㅊㄷ 1");
  expect(isChosungOnly(" ㅊㄷ ")).toBe(true);
  expect(isChosungOnly("ㅊㄷ 1")).toBe(false);
});
