import "client-only";

import type { ErrorResponse, SuccessResponse } from "@/domain/error";

// 서버가 응답하지 않을 때 로딩이 끝나지 않는 것을 막는다. 응답 본문을 다 받을 때까지의 시간이다.
const FETCH_TIMEOUT_MS = 5_000;

// useSWR 전용 — (url: string) => Promise<T>. 인증 쿠키는 동일 origin이라 브라우저가 자동으로 실어준다.
const fetcher = async <T>(url: string): Promise<T> => {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (res.ok) {
    const body: SuccessResponse<T> = await res.json();
    return body.data;
  }

  const body: ErrorResponse = await res.json();
  throw body.error;
};

export { fetcher };
