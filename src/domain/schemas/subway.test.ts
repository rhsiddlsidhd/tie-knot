import { describe, expect, it } from "vitest";
import { subwayStationLineRowSchema, subwayStationRowSchema } from "./subway";

describe("subwayStationRowSchema", () => {
  it("다른 필드의 값과 관계없이 역명을 읽는다", () => {
    expect(
      subwayStationRowSchema.parse({ STATION_NM: "서울역", FR_CODE: null }),
    ).toEqual({ STATION_NM: "서울역" });
  });

  it.each([[undefined], [null], [133]])("역명이 %s이면 거부한다", (name) => {
    expect(subwayStationRowSchema.safeParse({ STATION_NM: name }).success).toBe(
      false,
    );
  });
});

describe("subwayStationLineRowSchema", () => {
  it("다른 필드의 값과 관계없이 노선명을 읽는다", () => {
    expect(
      subwayStationLineRowSchema.parse({ LINE_NUM: "01호선", FR_CODE: null }),
    ).toEqual({ LINE_NUM: "01호선" });
  });

  it.each([[undefined], [null], [1]])("노선명이 %s이면 거부한다", (line) => {
    expect(
      subwayStationLineRowSchema.safeParse({ LINE_NUM: line }).success,
    ).toBe(false);
  });
});
