import {
  assert,
  beforeAll,
  describe,
  expect,
  it,
  type TestContext,
} from "vitest";
import { geocodeAddress } from "@/server/integrations/kakao/geocode-address";
import { requireEnv } from "@test/support/contract/require-env";

const isConnectTimeout = (error: unknown): boolean => {
  // AppError → fetch의 TypeError → undici 오류 순서로 원인이 들어 있다.
  for (let cause = error; cause instanceof Error; cause = cause.cause) {
    if ("code" in cause && cause.code === "UND_ERR_CONNECT_TIMEOUT")
      return true;
  }
  return false;
};

// GitHub 실행 서버 일부는 카카오에 접속하지 못한다(GH #536). 응답을 받지 못하면 형식을
// 판단할 수 없으므로 실패 대신 경고를 남긴다. 그 밖의 오류는 그대로 실패한다.
const geocodeOrSkip = async (address: string, context: TestContext) => {
  try {
    return await geocodeAddress(address);
  } catch (error) {
    if (!isConnectTimeout(error)) throw error;
    const message =
      "카카오에 연결하지 못해 주소 검색 응답을 확인하지 못했습니다.";
    await context.annotate(message, "warning");
    return context.skip(message);
  }
};

describe("카카오 주소 검색 API", () => {
  beforeAll(() => requireEnv("KAKAO_REST_API_KEY"));

  it("국내 주소를 검색하면 x는 경도, y는 위도로 응답한다", async (context) => {
    const { documents } = await geocodeOrSkip(
      "서울특별시 중구 세종대로 110",
      context,
    );

    const [document] = documents;
    assert.isDefined(document);
    // 좌표값은 바뀔 수 있어 한국의 경도와 위도 범위만 확인한다. 두 범위는 겹치지 않아
    // x와 y가 뒤바뀌면 실패한다.
    const longitude = Number(document.x);
    const latitude = Number(document.y);
    expect(longitude).toBeGreaterThan(124);
    expect(longitude).toBeLessThan(132);
    expect(latitude).toBeGreaterThan(33);
    expect(latitude).toBeLessThan(39);
  });

  it("없는 주소를 검색하면 빈 documents로 응답한다", async (context) => {
    const { documents } = await geocodeOrSkip(
      "없는시 없는구 없는로 99999",
      context,
    );

    expect(documents).toEqual([]);
  });
});
