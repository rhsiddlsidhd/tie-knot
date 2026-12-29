"use client";

import useSWR from "swr";
import type { AuthSessionResponse } from "@/domain/schemas/auth";
import { fetcher } from "@/client/fetcher";
const useAuth = () => {
  const {
    data: session,
    error,
    isLoading,
  } = useSWR<AuthSessionResponse>("/api/auth/me", fetcher, {
    revalidateOnFocus: false,
  });

  return {
    session: session ?? null,
    isLoading,
    // 로그인 전이면 서버가 null을 준다. undefined는 아직 한 번도 조회에 성공하지 못했다는 뜻이다.
    isError: error !== undefined && session === undefined,
  };
};

export { useAuth };
