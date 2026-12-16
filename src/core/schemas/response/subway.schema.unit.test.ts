import { describe, expect, it } from "vitest";
import {
  SubwayStationLineRowSchema,
  SubwayStationRowSchema,
} from "./subway.schema";

describe("SubwayStationRowSchema", () => {
  it("다른 필드의 값과 관계없이 역명을 읽는다", () => {
    expect(
      SubwayStationRowSchema.parse({ STATION_NM: "서울역", FR_CODE: null }),
    ).toEqual({ STATION_NM: "서울역" });
  });

  it.each([[undefined], [null], [133]])("역명이 %s이면 거부한다", (name) => {
    expect(SubwayStationRowSchema.safeParse({ STATION_NM: name }).success).toBe(
      false,
    );
  });
});

describe("SubwayStationLineRowSchema", () => {
  it("다른 필드의 값과 관계없이 노선명을 읽는다", () => {
    expect(
      SubwayStationLineRowSchema.parse({ LINE_NUM: "01호선", FR_CODE: null }),
    ).toEqual({ LINE_NUM: "01호선" });
  });

  it.each([[undefined], [null], [1]])("노선명이 %s이면 거부한다", (line) => {
    expect(
      SubwayStationLineRowSchema.safeParse({ LINE_NUM: line }).success,
    ).toBe(false);
  });
});
