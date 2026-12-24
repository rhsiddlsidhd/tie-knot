import "server-only";
import { NextResponse } from "next/server";
import type {
  ErrorPayload,
  SuccessResponse,
  ErrorResponse,
  ApiResponse,
} from "@/domain/error";
import { AppError, toErrorPayload } from "@/domain/error";

// Re-export types for convenience
type ApiRouteResponse<T = unknown> = NextResponse<ApiResponse<T>>;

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

// 응답에서는 숨기는 원문과 원본 오류를 서버 로그에 남긴다.
const logError = (e: unknown, logPrefix: string) => {
  if (e instanceof AppError) {
    console.error(
      `[${logPrefix}] ${e.code}: ${e.message}`,
      ...(e.cause !== undefined ? [e.cause] : []),
    );
    return;
  }

  console.error(`[${logPrefix}] Unknown error:`, e);
};

// route.ts(채널 B) 전용 최종 wrapping — HTTP status 매핑 + Response 번역까지 담당.
const routeError = (e: unknown): NextResponse<ErrorResponse> => {
  logError(e, "Route");
  // 브라우저에서 원문을 가리면 응답에 이미 실린 뒤이므로 서버에서 변환한다.
  const error = toErrorPayload(e);
  return NextResponse.json({ success: false, error }, { status: error.status });
};

// Server Action(채널 A) 전용 최종 wrapping — 함수 리턴값으로 번역까지 담당.
const actionError = (e: unknown): ActionErrorResult => {
  logError(e, "Action");
  return { success: false, error: toErrorPayload(e) };
};

export {
  routeSuccess,
  routeError,
  actionError,
  type SuccessResponse,
  type ErrorResponse,
  type ApiResponse,
  type ApiRouteResponse,
};
