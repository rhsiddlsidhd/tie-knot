import * as z from "zod";

// 카카오 로컬 API 원본 응답을 그대로 프록시한다 — 우리가 소유하지 않는 외부 계약이라
// 앱이 읽는 좌표만 고정하고 나머지 필드는 느슨하게 통과시킨다(카카오 쪽 스펙 변경에
// 우리 타입이 종속되지 않도록). 좌표는 숫자 형식의 문자열로 온다 — 형식이 어긋난 값을
// 통과시키면 화면에서 Number()가 NaN이 된다.
const coordinateSchema = z.string().regex(/^-?\d+(\.\d+)?$/);

const kakaoMapResponseSchema = z.object({
  meta: z.record(z.string(), z.unknown()).optional(),
  documents: z.array(
    z.looseObject({ x: coordinateSchema, y: coordinateSchema }),
  ),
});

type KakaoMapResponse = z.infer<typeof kakaoMapResponseSchema>;

export { kakaoMapResponseSchema, type KakaoMapResponse };
