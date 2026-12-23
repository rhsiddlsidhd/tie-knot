import { describe, expect, it } from "vitest";
import { PREMIUM_FEATURE_ACTIVE_LABELS } from "./premium-feature";

describe("PREMIUM_FEATURE_ACTIVE_LABELS", () => {
  it("isActive의 문자열 true·false를 등록 가능·등록 중단 라벨로 바꾼다", () => {
    expect(PREMIUM_FEATURE_ACTIVE_LABELS).toStrictEqual({
      true: "등록 가능",
      false: "등록 중단",
    });
  });
});
