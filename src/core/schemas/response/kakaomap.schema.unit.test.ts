import { describe, expect, it } from "vitest";
import { KakaomapResponseSchema } from "./kakaomap.schema";

describe("KakaomapResponseSchema", () => {
  it.each([
    ["소수", "126.977829174031", "37.5663174209601"],
    ["정수", "127", "37"],
    ["음수", "-70.5", "-33.4"],
  ])("숫자 형식 문자열 좌표(%s)를 허용한다", (_case, x, y) => {
    expect(
      KakaomapResponseSchema.safeParse({ documents: [{ x, y }] }).success,
    ).toBe(true);
  });

  it.each([
    ["빈 문자열", ""],
    ["공백", " "],
    ["숫자가 아닌 문자열", "동경"],
    ["숫자 뒤에 다른 문자", "127.0E"],
    ["number 타입", 127.0473],
    ["누락", undefined],
  ])("좌표가 %s이면 거부한다", (_case, value) => {
    const valid = "37.5172";

    expect(
      KakaomapResponseSchema.safeParse({ documents: [{ x: value, y: valid }] })
        .success,
    ).toBe(false);
    expect(
      KakaomapResponseSchema.safeParse({ documents: [{ x: valid, y: value }] })
        .success,
    ).toBe(false);
  });

  it("앱이 읽지 않는 문서 필드는 그대로 통과시킨다", () => {
    const response = {
      documents: [{ x: "127.0473", y: "37.5172", address_type: "ROAD_ADDR" }],
    };

    expect(KakaomapResponseSchema.parse(response)).toEqual(response);
  });
});
