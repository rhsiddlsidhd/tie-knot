import { describe, expect, it } from "vitest";
import * as z from "zod";
import { parseSeoulOpenApiResponse } from "./seoul-open-api-parser";

const SERVICE_NAME = "SearchSTNBySubwayLineInfo";

const RowSchema = z.object({ STATION_NM: z.string() });

describe("parseSeoulOpenApiResponse", () => {
  it("서비스명 wrapper가 있으면 success로 totalCount와 rows를 반환한다", () => {
    const json = {
      [SERVICE_NAME]: {
        list_total_count: 2,
        RESULT: { CODE: "INFO-000", MESSAGE: "정상 처리되었습니다" },
        row: [{ STATION_NM: "서울" }, { STATION_NM: "시청" }],
      },
    };

    expect(parseSeoulOpenApiResponse(SERVICE_NAME, json, RowSchema)).toEqual({
      kind: "success",
      totalCount: 2,
      rows: [{ STATION_NM: "서울" }, { STATION_NM: "시청" }],
    });
  });

  it("서비스명 wrapper 안에 row가 없으면 빈 배열로 채운다", () => {
    const json = {
      [SERVICE_NAME]: {
        list_total_count: 0,
        RESULT: { CODE: "INFO-000", MESSAGE: "정상 처리되었습니다" },
      },
    };

    expect(parseSeoulOpenApiResponse(SERVICE_NAME, json, RowSchema)).toEqual({
      kind: "success",
      totalCount: 0,
      rows: [],
    });
  });

  it("wrapper 없이 bare RESULT.CODE가 INFO-200이면 결과 0건을 success로 취급한다", () => {
    const json = {
      RESULT: { CODE: "INFO-200", MESSAGE: "해당 데이터가 없습니다." },
    };

    expect(parseSeoulOpenApiResponse(SERVICE_NAME, json, RowSchema)).toEqual({
      kind: "success",
      totalCount: 0,
      rows: [],
    });
  });

  it("wrapper 없이 bare RESULT.CODE가 에러면 failure로 code와 message를 반환한다", () => {
    const json = {
      RESULT: {
        CODE: "ERROR-336",
        MESSAGE: "일별 트래픽 제한을 초과했습니다.",
      },
    };

    expect(parseSeoulOpenApiResponse(SERVICE_NAME, json, RowSchema)).toEqual({
      kind: "failure",
      code: "ERROR-336",
      message: "일별 트래픽 제한을 초과했습니다.",
    });
  });

  it("RESULT조차 없는 예상 밖 응답은 UNKNOWN 코드의 failure로 정규화한다", () => {
    const json = {};

    expect(parseSeoulOpenApiResponse(SERVICE_NAME, json, RowSchema)).toEqual({
      kind: "failure",
      code: "UNKNOWN",
      message: "알 수 없는 오류",
    });
  });

  it("다른 서비스명 wrapper가 섞여 있어도 요청한 서비스명 기준으로 판정한다", () => {
    const json = {
      SomeOtherService: {
        list_total_count: 5,
        RESULT: { CODE: "INFO-000", MESSAGE: "정상 처리되었습니다" },
        row: [{ STATION_NM: "무관한 응답" }],
      },
      RESULT: { CODE: "INFO-200", MESSAGE: "해당 데이터가 없습니다." },
    };

    expect(parseSeoulOpenApiResponse(SERVICE_NAME, json, RowSchema)).toEqual({
      kind: "success",
      totalCount: 0,
      rows: [],
    });
  });

  it.each([
    ["본문이 null", null],
    ["본문이 배열", []],
    ["서비스 값이 객체가 아님", { [SERVICE_NAME]: "점검 중" }],
    ["list_total_count 없음", { [SERVICE_NAME]: { row: [] } }],
    [
      "row가 배열이 아님",
      { [SERVICE_NAME]: { list_total_count: 1, row: { STATION_NM: "서울" } } },
    ],
    [
      "행에 필요한 필드가 없음",
      {
        [SERVICE_NAME]: {
          list_total_count: 2,
          row: [{ STATION_NM: "서울" }, { STATION_NAME: "시청" }],
        },
      },
    ],
  ])("응답 형태가 다르면(%s) failure로 정규화한다", (_case, json) => {
    expect(
      parseSeoulOpenApiResponse(SERVICE_NAME, json, RowSchema),
    ).toMatchObject({ kind: "failure" });
  });
});
