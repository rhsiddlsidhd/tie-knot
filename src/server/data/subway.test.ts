import "server-only";
import { expect, it, vi } from "vitest";
import { getSubwayStationLines } from "./subway";

vi.mock("@/server/integrations/seoul-open-api/fetch-seoul-open-api", () => ({
  fetchSeoulOpenApi: vi
    .fn()
    .mockResolvedValue([
      { LINE_NUM: "02호선" },
      { LINE_NUM: "02호선" },
      { LINE_NUM: "신분당선" },
    ]),
}));

it("환승역의 중복 노선을 제거하고 각 노선의 표시 색상을 반환한다", async () => {
  expect(await getSubwayStationLines("강남")).toEqual({
    station: "강남",
    lines: [
      { name: "02호선", color: "#00A84D" },
      { name: "신분당선", color: "#D4003B" },
    ],
  });
});
