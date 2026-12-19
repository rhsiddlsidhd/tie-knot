/**
 * Success response structure.
 */
interface SuccessResponse<T> {
  success: true;
  data: T;
}

/**
 * Unified error response structure — `error`는 `ErrorPayload`(아래 정의)를 그대로 싣는다.
 */
interface ErrorResponse {
  success: false;
  error: ErrorPayload;
}

/**
 * Generic API response (success or error).
 */
type ApiResponse<T = unknown> = SuccessResponse<T> | ErrorResponse;

const ERROR_CATEGORIES = [
  "VALIDATION",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "INTERNAL",
  "EXTERNAL_SERVICE",
] as const;

type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

/**
 * DAL이 던지는 앱 고유 에러. HTTP status는 모른다 — route.ts 경계에서만 번역한다.
 */
class AppError extends Error {
  category: ErrorCategory;
  fieldErrors?: Record<string, string[]>;

  constructor(
    category: ErrorCategory,
    message: string,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
    this.category = category;
    if (fieldErrors !== undefined) this.fieldErrors = fieldErrors;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * 클라이언트-facing 에러 표현. 채널 A 리턴과 채널 B Response body가 공유한다.
 */
interface ErrorPayload {
  category: ErrorCategory;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

const ERROR_SAFE_MESSAGES = {
  INTERNAL: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
  EXTERNAL_SERVICE:
    "외부 서비스 연동에 실패했습니다. 잠시 후 다시 시도해주세요.",
} as const satisfies Partial<Record<ErrorCategory, string>>;

/**
 * API 응답에서 특정 필드의 에러 메시지를 안전하게 추출합니다.
 * 옵셔널 체이닝을 사용하여 런타임 에러를 방지합니다.
 *
 * @param state - useActionState가 반환하는 전체 응답 상태
 * @param field - 에러를 확인할 필드명
 * @returns 필드의 첫 번째 에러 메시지 또는 undefined
 *
 * @example
 * const emailError = getFieldError(state, 'email');
 * {emailError && <p className="text-red-500">{emailError}</p>}
 */
const getFieldError = (
  state: ApiResponse<unknown> | null,
  field: string,
): string | undefined => {
  // state가 없거나, 성공 상태이면 에러가 없으므로 undefined를 반환합니다.
  if (!state || state.success === true) {
    return undefined;
  }

  return state.error.fieldErrors?.[field]?.[0];
};

/**
 * API 응답에 필드 에러가 있는지 확인
 *
 * @param state - API 응답 상태
 * @returns 필드 에러 존재 여부
 *
 * @example
 * if (hasFieldErrors(state)) {
 *   // 필드별 에러 처리
 * }
 */

const hasFieldErrors = (error: ErrorResponse["error"]): boolean => {
  return Boolean(
    error.fieldErrors && Object.keys(error.fieldErrors).length > 0,
  );
};

export {
  ERROR_CATEGORIES,
  AppError,
  type SuccessResponse,
  type ErrorResponse,
  type ApiResponse,
  type ErrorCategory,
  type ErrorPayload,
  ERROR_SAFE_MESSAGES,
  getFieldError,
  hasFieldErrors,
};
