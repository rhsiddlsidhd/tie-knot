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

// 오류 종류별 HTTP 상태. 서비스는 숫자 대신 종류만 고른다.
const ERROR_STATUS_BY_CODE = {
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL: 500,
  EXTERNAL_SERVICE: 502,
} as const;

type ErrorCode = keyof typeof ERROR_STATUS_BY_CODE;

interface AppErrorOptions {
  /** 입력 이름별 오류 문구. 입력 검증 실패에만 쓴다. */
  errors?: Record<string, string[]>;
  /** 원본 오류. 서버 로그에만 남기고 응답에는 싣지 않는다. */
  cause?: unknown;
}

/**
 * 서버에서 던지는 앱 고유 오류. status·message·errors는 응답의 ErrorPayload와 짝을 이루고,
 * code와 cause는 서버 안에서만 쓴다. status는 code에서 정해지므로 직접 넘기지 않는다.
 */
class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly errors?: Record<string, string[]>;

  constructor(code: ErrorCode, message: string, options: AppErrorOptions = {}) {
    super(message, options);
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_STATUS_BY_CODE[code];
    if (options.errors !== undefined) this.errors = options.errors;
  }
}

/**
 * 클라이언트-facing 에러 표현. 채널 A 리턴과 채널 B Response body가 공유한다.
 */
interface ErrorPayload {
  /** HTTP 상태와 같은 숫자. HTTP API는 실제 응답 상태로도 쓴다. */
  status: number;
  message: string;
  /** 입력 이름별 오류 문구. 입력 검증에 실패했을 때만 있다. */
  errors?: Record<string, string[]>;
}

const ERROR_SAFE_MESSAGES = {
  INTERNAL: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
  EXTERNAL_SERVICE:
    "외부 서비스 연동에 실패했습니다. 잠시 후 다시 시도해주세요.",
} as const satisfies Partial<Record<ErrorCode, string>>;

const isErrorPayload = (error: unknown): error is ErrorPayload =>
  typeof error === "object" &&
  error !== null &&
  !(error instanceof Error) &&
  "status" in error &&
  typeof error.status === "number" &&
  "message" in error &&
  typeof error.message === "string";

const isSafeMessageCode = (
  code: ErrorCode,
): code is keyof typeof ERROR_SAFE_MESSAGES => code in ERROR_SAFE_MESSAGES;

/**
 * 어떤 오류든 화면에 보여도 되는 ErrorPayload로 바꾼다. 서버와 브라우저가 함께 쓴다.
 * 서버가 이미 바꾼 본문은 그대로 두고, 우리가 만들지 않은 오류는 원문을 숨긴다.
 */
const toErrorPayload = (error: unknown): ErrorPayload => {
  if (error instanceof AppError) {
    return {
      status: error.status,
      message: isSafeMessageCode(error.code)
        ? ERROR_SAFE_MESSAGES[error.code]
        : error.message,
      ...(error.errors !== undefined ? { errors: error.errors } : {}),
    };
  }

  if (isErrorPayload(error)) return error;

  return {
    status: ERROR_STATUS_BY_CODE.INTERNAL,
    message: ERROR_SAFE_MESSAGES.INTERNAL,
  };
};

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

  return state.error.errors?.[field]?.[0];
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
  return Boolean(error.errors && Object.keys(error.errors).length > 0);
};

export {
  ERROR_STATUS_BY_CODE,
  AppError,
  type SuccessResponse,
  type ErrorResponse,
  type ApiResponse,
  type ErrorCode,
  type ErrorPayload,
  ERROR_SAFE_MESSAGES,
  getFieldError,
  hasFieldErrors,
  toErrorPayload,
};
