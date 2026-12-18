import { beforeEach, describe, expect, it } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse, delay } from "msw";
import { mswServer } from "@test/support/fake-servers/msw-server";
import { TestSWR } from "@test/support/setup/test-swr";
import type { AuthSession } from "@/core/schemas/response/auth.schema";
import { useAuth } from "./useAuth";

const session: AuthSession = {
  role: "ADMIN",
  email: "admin@b.com",
  userId: "user-1",
};

// /api/auth/me는 routeSuccess(session)을 리턴한다 — 세션이 없으면 data가 null이다.
beforeEach(() => {
  mswServer.use(
    http.get("http://localhost/api/auth/me", async () => {
      await delay(50);
      return HttpResponse.json({ success: true, data: session });
    }),
  );
});

describe("실제 useSWR + fetcher + MSW /api/auth/me 경계", () => {
  it("성공 응답 봉투를 fetcher가 벗겨 session으로 그대로 노출한다", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: TestSWR });

    await waitFor(() => expect(result.current.session).toEqual(session));
    expect(result.current.isLoading).toBe(false);
  });

  it("세션이 없으면(data:null) session이 null이다", async () => {
    mswServer.use(
      http.get("http://localhost/api/auth/me", () =>
        HttpResponse.json({ success: true, data: null }),
      ),
    );

    const { result } = renderHook(() => useAuth(), { wrapper: TestSWR });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.session).toBeNull();
  });

  it("응답이 도착하기 전엔 isLoading:true이고 session은 null이다", () => {
    const { result } = renderHook(() => useAuth(), { wrapper: TestSWR });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.session).toBeNull();
  });
});
