"use client";

import useSWR from "swr";
import type { AuthSessionResponse } from "@/domain/schemas/auth";
import { fetcher } from "@/client/fetcher";
const useAuth = () => {
  const { data: session, isLoading } = useSWR<AuthSessionResponse>(
    "/api/auth/me",
    fetcher,
    { revalidateOnFocus: false },
  );

  return { session: session ?? null, isLoading };
};

export { useAuth };
