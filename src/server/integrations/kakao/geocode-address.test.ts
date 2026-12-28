import "server-only";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { geocodeAddress } from "./geocode-address";
import { AppError } from "@/domain/error";

const mockResponse = (status: number, ok: boolean, body: string): Response => {
  return {
    ok,
    status,
    text: async () => body,
  } as Response;
};

describe("geocodeAddress", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("정상 응답이면 documents를 포함한 응답을 그대로 반환한다", async () => {
    const body = JSON.stringify({
      meta: { total_count: 1 },
      documents: [{ address_name: "서울 강남구", x: "127.0473", y: "37.5172" }],
    });
    vi.mocked(fetch).mockResolvedValueOnce(mockResponse(200, true, body));

    await expect(geocodeAddress("서울 강남구")).resolves.toEqual({
      meta: { total_count: 1 },
      documents: [{ address_name: "서울 강남구", x: "127.0473", y: "37.5172" }],
    });
  });

  it("요청 URL에 query를 encodeURIComponent로 인코딩해 담는다", async () => {
    const body = JSON.stringify({ meta: { total_count: 0 }, documents: [] });
    vi.mocked(fetch).mockResolvedValueOnce(mockResponse(200, true, body));

    await geocodeAddress("서울 강남구 1번지");

    expect(fetch).toHaveBeenCalledWith(
      `https://dapi.kakao.com/v2/local/search/address?query=${encodeURIComponent("서울 강남구 1번지")}`,
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: expect.stringContaining("KakaoAK"),
        }),
      }),
    );
  });

  it("network 요청 자체가 실패하면 EXTERNAL_SERVICE로 분류한다", async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError("failed to fetch"));

    await expect(geocodeAddress("서울 강남구")).rejects.toBeInstanceOf(
      AppError,
    );
    await expect(geocodeAddress("서울 강남구")).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE",
    });
  });

  it("network 요청이 실패하면 원본 오류를 cause로 남긴다", async () => {
    const connectTimeout = new TypeError("fetch failed", {
      cause: { code: "UND_ERR_CONNECT_TIMEOUT" },
    });
    vi.mocked(fetch).mockRejectedValueOnce(connectTimeout);

    const error = await geocodeAddress("서울 강남구").catch((e: unknown) => e);

    expect(error).toHaveProperty("cause", connectTimeout);
  });

  it("응답 형태가 다르면 어느 필드가 틀렸는지 cause로 남긴다", async () => {
    const body = JSON.stringify({ documents: [{ x: "127.0473", y: "북위" }] });
    vi.mocked(fetch).mockResolvedValueOnce(mockResponse(200, true, body));

    await expect(geocodeAddress("서울 강남구")).rejects.toMatchObject({
      cause: { issues: [{ path: ["documents", 0, "y"] }] },
    });
  });

  it("JSON이 아닌 응답을 EXTERNAL_SERVICE로 분류한다", async () => {
    vi.mocked(fetch).mockResolvedValue(
      mockResponse(200, true, "<html>maintenance</html>"),
    );

    await expect(geocodeAddress("서울 강남구")).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE",
    });
  });

  it.each([
    ["본문이 null", null],
    ["documents 없음", { meta: { total_count: 1 } }],
    ["documents가 배열이 아님", { documents: {} }],
    ["좌표 없음", { documents: [{ address_name: "서울 강남구" }] }],
    ["좌표가 빈 문자열", { documents: [{ x: "", y: "" }] }],
    ["좌표가 숫자 형식이 아님", { documents: [{ x: "동경", y: "북위" }] }],
  ])(
    "status 200이어도 응답 형태가 다르면(%s) EXTERNAL_SERVICE로 분류한다",
    async (_case, body) => {
      vi.mocked(fetch).mockResolvedValue(
        mockResponse(200, true, JSON.stringify(body)),
      );

      await expect(geocodeAddress("서울 강남구")).rejects.toMatchObject({
        code: "EXTERNAL_SERVICE",
        message: "카카오맵 API 응답 형태가 예상과 다릅니다.",
      });
    },
  );

  it("검색 결과가 없으면 빈 documents를 반환한다", async () => {
    const body = JSON.stringify({ meta: { total_count: 0 }, documents: [] });
    vi.mocked(fetch).mockResolvedValueOnce(mockResponse(200, true, body));

    await expect(geocodeAddress("없는 주소")).resolves.toEqual({
      meta: { total_count: 0 },
      documents: [],
    });
  });

  it("HTTP status가 실패(ok:false)면 EXTERNAL_SERVICE로 분류하고 응답 message를 사용한다", async () => {
    const body = JSON.stringify({
      message: "요청 파라미터가 올바르지 않습니다.",
    });
    vi.mocked(fetch).mockResolvedValue(mockResponse(400, false, body));

    await expect(geocodeAddress("")).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE",
      message: "요청 파라미터가 올바르지 않습니다.",
    });
  });

  it("status 200이어도 본문에 errorType이 있으면 EXTERNAL_SERVICE로 분류한다", async () => {
    const body = JSON.stringify({
      errorType: "InvalidApiKeyError",
      message: "인증키가 유효하지 않습니다.",
    });
    vi.mocked(fetch).mockResolvedValue(mockResponse(200, true, body));

    await expect(geocodeAddress("서울 강남구")).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE",
      message: "인증키가 유효하지 않습니다.",
    });
  });

  it("실패 응답에 message가 없으면 기본 메시지를 사용한다", async () => {
    const body = JSON.stringify({ errorType: "SomeError" });
    vi.mocked(fetch).mockResolvedValue(mockResponse(200, true, body));

    await expect(geocodeAddress("서울 강남구")).rejects.toMatchObject({
      code: "EXTERNAL_SERVICE",
      message: "주소 검색에 실패했습니다.",
    });
  });
});
