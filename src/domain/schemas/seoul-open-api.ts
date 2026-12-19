import * as z from "zod";

// 서울 열린데이터광장 API는 두 가지 응답 shape을 섞어 쓴다 — 성공 시엔 서비스명 키로 한 번 감싸고
// (list_total_count/RESULT/row), 에러거나 결과 0건이면 서비스명 wrapper 없이 RESULT만 bare로 온다.
// 이 차이를 감안 안 하면 파서가 항상 같은 shape을 기대하다 깨진다.
//
// discriminant는 boolean(success: true/false)이 아니라 문자열 리터럴(kind)로 둔다 — 이 프로젝트
// TS 환경에서 boolean 리터럴 discriminant는 narrowing이 안 되는 케이스를 실제로 겪었다(재현 확인됨,
// 문자열 리터럴 discriminant는 정상 동작).
interface SeoulOpenApiSuccess<T> {
  kind: "success";
  totalCount: number;
  rows: T[];
}

interface SeoulOpenApiFailure {
  kind: "failure";
  code: string;
  message: string;
}

type SeoulOpenApiResult<T> = SeoulOpenApiSuccess<T> | SeoulOpenApiFailure;

// 결과 0건(INFO-200)도 실패가 아니라 "정상, 빈 배열"로 취급한다 — 실제 에러(인증키 무효/파라미터 오류 등)만 실패로 분류한다.
const EMPTY_RESULT_CODE = "INFO-200";

const bareResponseSchema = z.object({
  RESULT: z.object({ CODE: z.string(), MESSAGE: z.string() }),
});

// rowSchema에는 호출하는 쪽이 실제로 읽는 필드만 적는다 — 나머지 필드 변경으로 실패하지 않게 한다.
const parseSeoulOpenApiResponse = <T>(
  serviceName: string,
  json: unknown,
  rowSchema: z.ZodType<T>,
): SeoulOpenApiResult<T> => {
  const service = (json as Record<string, unknown> | null)?.[serviceName];

  if (service !== undefined) {
    const parsed = z
      .object({
        list_total_count: z.number(),
        row: z.array(rowSchema).nullish(),
      })
      .safeParse(service);

    if (!parsed.success) {
      return {
        kind: "failure",
        code: "INVALID_RESPONSE",
        message: "응답 형태가 예상과 다릅니다.",
      };
    }

    return {
      kind: "success",
      totalCount: parsed.data.list_total_count,
      rows: parsed.data.row ?? [],
    };
  }

  const bare = bareResponseSchema.safeParse(json);
  if (!bare.success) {
    return { kind: "failure", code: "UNKNOWN", message: "알 수 없는 오류" };
  }

  const { CODE, MESSAGE } = bare.data.RESULT;
  if (CODE === EMPTY_RESULT_CODE) {
    return { kind: "success", totalCount: 0, rows: [] };
  }

  return { kind: "failure", code: CODE, message: MESSAGE };
};

export { parseSeoulOpenApiResponse, type SeoulOpenApiResult };
