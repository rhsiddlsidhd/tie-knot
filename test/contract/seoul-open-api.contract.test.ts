import { beforeAll, describe, expect, it } from "vitest";
import { fetchSeoulOpenApi } from "@/server/integrations/seoul-open-api/fetch-seoul-open-api";
import {
  subwayStationLineRowSchema,
  subwayStationRowSchema,
} from "@/domain/schemas/subway";
import { requireEnv } from "@test/support/contract/require-env";

const nonEmptyString = expect.stringMatching(/\S/);

describe("서울 열린데이터광장 지하철 API", () => {
  beforeAll(() => requireEnv("SUBWAY_SEOUL_BASE_URL", "SEOUL_PUBLIC_API_KEY"));

  it("역 목록의 각 행이 역명을 가진다", async () => {
    const rows = await fetchSeoulOpenApi(
      "SearchSTNBySubwayLineInfo",
      [1, 5],
      subwayStationRowSchema,
    );

    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row).toMatchObject({ STATION_NM: nonEmptyString });
    }
  });

  it("역명 검색의 각 행이 노선명을 가진다", async () => {
    const rows = await fetchSeoulOpenApi(
      "SearchInfoBySubwayNameService",
      [1, 50, "서울역"],
      subwayStationLineRowSchema,
    );

    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row).toMatchObject({ LINE_NUM: nonEmptyString });
    }
  });
});
