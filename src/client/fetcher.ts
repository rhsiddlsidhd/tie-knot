import "client-only";

import type { ErrorResponse, SuccessResponse } from "@/domain/error";

// useSWR 전용 — (url: string) => Promise<T>. 인증 쿠키는 동일 origin이라 브라우저가 자동으로 실어준다.
const fetcher = async <T>(url: string): Promise<T> => {
  const res = await fetch(url);

  if (res.ok) {
    const body: SuccessResponse<T> = await res.json();
    return body.data;
  }

  const body: ErrorResponse = await res.json();
  throw body.error;
};

export { fetcher };
