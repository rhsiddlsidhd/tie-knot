import { describe, expect, it } from "vitest";
import {
  FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS,
  PREMIUM_FEATURE_ACTIVE_LABELS,
} from "./premium-feature";

describe("PREMIUM_FEATURE_ACTIVE_LABELS", () => {
  it("isActive의 문자열 true·false를 등록 가능·등록 중단 라벨로 바꾼다", () => {
    expect(PREMIUM_FEATURE_ACTIVE_LABELS).toStrictEqual({
      true: "등록 가능",
      false: "등록 중단",
    });
  });
});

describe("FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS", () => {
  it("연결 여부 필터 값을 연결됨·미연결 라벨로 바꾼다", () => {
    expect(FEATURE_PRODUCT_BINDING_STATUS_FILTER_LABELS).toStrictEqual({
      attached: "연결됨",
      unattached: "미연결",
    });
  });
});
