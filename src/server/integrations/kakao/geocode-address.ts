import "server-only";
import { AppError } from "@/domain/error";
import { kakaoMapResponseSchema } from "@/domain/schemas/kakao-map";
import type { KakaoMapResponse } from "@/domain/schemas/kakao-map";

const GEOCODE_URL = "https://dapi.kakao.com/v2/local/search/address";

interface KakaoErrorBody {
  errorType?: string;
  message?: string;
}

/**
 * 카카오 로컬 API 주소 검색 — 청첩장 예식장 좌표를 얻는다.
 *
 * 카카오는 인증 실패·잘못된 파라미터를 상태코드로만 알리지 않고 200 본문의
 * `errorType`으로도 알린다. 그래서 `response.ok`만으로는 성공을 판정할 수 없다.
 * 성공으로 보이는 응답도 스키마로 검증해, 좌표 없는 본문이 성공으로 나가지 않게 한다.
 */
const geocodeAddress = async (address: string): Promise<KakaoMapResponse> => {
  const restApiKey = process.env.KAKAO_REST_API_KEY;

  let response: Response;
  try {
    response = await fetch(
      `${GEOCODE_URL}?query=${encodeURIComponent(address)}`,
      { headers: { Authorization: `KakaoAK ${restApiKey}` } },
    );
  } catch (error) {
    throw new AppError(
      "EXTERNAL_SERVICE",
      `카카오맵 API 요청 실패: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }

  const text = await response.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AppError(
      "EXTERNAL_SERVICE",
      `카카오맵 API가 JSON이 아닌 응답을 반환함 (status=${response.status}): ${text.slice(0, 300)}`,
    );
  }

  const errorBody = data as KakaoErrorBody | null;
  if (!response.ok || errorBody?.errorType) {
    throw new AppError(
      "EXTERNAL_SERVICE",
      errorBody?.message ?? "주소 검색에 실패했습니다.",
    );
  }

  const parsed = kakaoMapResponseSchema.safeParse(data);
  if (!parsed.success) {
    throw new AppError(
      "EXTERNAL_SERVICE",
      "카카오맵 API 응답 형태가 예상과 다릅니다.",
      { cause: parsed.error },
    );
  }

  return parsed.data;
};

export { geocodeAddress };
