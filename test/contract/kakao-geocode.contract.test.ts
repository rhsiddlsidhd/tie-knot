import { assert, beforeAll, describe, expect, it } from "vitest";
import { geocodeAddress } from "@/server/integrations/kakao/geocode-address";
import { requireEnv } from "@test/support/contract/require-env";

describe("카카오 주소 검색 API", () => {
  beforeAll(() => requireEnv("KAKAO_REST_API_KEY"));

  it("좌표를 숫자로 읽을 수 있는 x·y로 응답한다", async () => {
    const { documents } = await geocodeAddress("서울특별시 중구 세종대로 110");

    expect(documents.length).toBeGreaterThan(0);
    const [document] = documents;
    assert.isDefined(document);
    const { x, y } = document;
    // 좌표값 자체가 아니라 앱이 Number()로 읽는 형식을 확인한다.
    expect(x).toMatch(/^\d+(\.\d+)?$/);
    expect(y).toMatch(/^\d+(\.\d+)?$/);
  });
});
