import "server-only";
import { NextResponse } from "next/server";
import type {
  ErrorCategory,
  ErrorPayload,
  SuccessResponse,
  ErrorResponse,
  ApiResponse,
} from "@/domain/error";
import { AppError, ERROR_SAFE_MESSAGES } from "@/domain/error";

// Re-export types for convenience
type ApiRouteResponse<T = unknown> = NextResponse<ApiResponse<T>>;

// 서비스 오류를 HTTP와 분리하기 위해 응답 경계에서만 상태 코드로 변환한다.
const ERROR_STATUS_MAP: Record<ErrorCategory, number> = {
  VALIDATION: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL: 500,
  EXTERNAL_SERVICE: 502,
};

const SAFE_MESSAGES: Partial<Record<string, string>> = ERROR_SAFE_MESSAGES;

interface ActionErrorResult {
  success: false;
  error: ErrorPayload;
}

const routeSuccess = <T>(
  data: T,
  status: number = 200,
): NextResponse<SuccessResponse<T>> => {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status },
  );
};

// route.ts(채널 B)/Server Action(채널 A) 공용 — AppError 캐치·로깅·민감분류 message 일반화만 담당한다.
// 최종 응답 shape(Response vs 함수 리턴값)으로의 wrapping은 아래 routeError/actionError가 한다.
// 브라우저에서 메시지를 가리면 응답에 이미 원문이 실리므로 서버에서 변환한다.
const toErrorPayload = (e: unknown, logPrefix: string): ErrorPayload => {
  if (e instanceof AppError) {
    console.error(`[${logPrefix}] ${e.category}: ${e.message}`);
    return {
      category: e.category,
      message: SAFE_MESSAGES[e.category] ?? e.message,
      ...(e.fieldErrors !== undefined ? { fieldErrors: e.fieldErrors } : {}),
    };
  }

  console.error(`[${logPrefix}] Unknown error:`, e);
  return { category: "INTERNAL", message: ERROR_SAFE_MESSAGES.INTERNAL };
};

// route.ts(채널 B) 전용 최종 wrapping — HTTP status 매핑 + Response 번역까지 담당.
const routeError = (e: unknown): NextResponse<ErrorResponse> => {
  const error = toErrorPayload(e, "Route");
  return NextResponse.json(
    { success: false, error },
    { status: ERROR_STATUS_MAP[error.category] },
  );
};

// Server Action(채널 A) 전용 최종 wrapping — 함수 리턴값으로 번역까지 담당.
const actionError = (e: unknown): ActionErrorResult => {
  return { success: false, error: toErrorPayload(e, "Action") };
};

export {
  ERROR_STATUS_MAP,
  routeSuccess,
  toErrorPayload,
  routeError,
  actionError,
  type SuccessResponse,
  type ErrorResponse,
  type ApiResponse,
  type ApiRouteResponse,
};
