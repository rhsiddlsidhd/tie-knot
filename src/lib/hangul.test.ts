import { expect, it } from "vitest";

import { buildChosungPattern, getChosung, isChosungOnly } from "./hangul";

it("한글 음절만 초성으로 바꾸고 공백과 숫자는 보존한다", () => {
  expect(getChosung("첫돌 1")).toBe("ㅊㄷ 1");
  expect(isChosungOnly(" ㅊㄷ ")).toBe(true);
  expect(isChosungOnly("ㅊㄷ 1")).toBe(false);
});

it.each([
  {
    term: "ㅋㄷ",
    matched: ["소이 캔들", "캔디", "ㅋㄷ"],
    unmatched: ["칸막이"],
  },
  { term: "캔ㄷ", matched: ["소이 캔들", "캔디"], unmatched: ["콘돌"] },
  { term: "캔들", matched: ["소이 캔들"], unmatched: ["캔디", "콘돌"] },
  { term: "ㄱ", matched: ["가위", "깋"], unmatched: ["까치", "나비"] },
  { term: "ㅎ", matched: ["하늘", "힣"], unmatched: ["파도"] },
  { term: "1+1 (특가)", matched: ["1+1 (특가) 비누"], unmatched: ["11 특가"] },
])(
  "$term 검색은 초성은 같은 초성의 음절로, 나머지는 글자 그대로 찾는다",
  ({ term, matched, unmatched }) => {
    const pattern = new RegExp(buildChosungPattern(term));
    expect(matched.filter((title) => !pattern.test(title))).toEqual([]);
    expect(unmatched.filter((title) => pattern.test(title))).toEqual([]);
  },
);
