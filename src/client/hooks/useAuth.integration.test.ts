import { beforeEach, describe, expect, it } from "vitest";
import { createElement, type PropsWithChildren } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse, delay } from "msw";
import { SWRConfig } from "swr";
import { mswServer } from "@test/support/fake-servers/msw-server";
import { TestSWR } from "@test/support/setup/test-swr";
import type { AuthSession } from "@/domain/schemas/auth";
import { useAuth } from "./useAuth";

const session: AuthSession = {
  role: "ADMIN",
  email: "admin@b.com",
  userId: "user-1",
};

const failAuthRequest = () =>
  HttpResponse.json(
    { success: false, error: { status: 500, message: "서버 오류" } },
    { status: 500 },
  );

// 실패한 조회를 SWR이 곧바로 다시 시도하게 한다.
const FastRetrySWR = ({ children }: PropsWithChildren) =>
  createElement(
    TestSWR,
    null,
    createElement(SWRConfig, { value: { errorRetryInterval: 1 } }, children),
  );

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
    expect(result.current.isError).toBe(false);
  });

  it("조회에 실패하면 로그인 전과 달리 isError가 true다", async () => {
    mswServer.use(http.get("http://localhost/api/auth/me", failAuthRequest));

    const { result } = renderHook(() => useAuth(), { wrapper: TestSWR });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.session).toBeNull();
  });

  it("실패한 조회를 다시 시도하는 동안에도 isError를 유지한다", async () => {
    mswServer.use(
      http.get("http://localhost/api/auth/me", failAuthRequest, { once: true }),
      http.get("http://localhost/api/auth/me", async () => {
        await delay("infinite");
      }),
    );

    const { result } = renderHook(() => useAuth(), { wrapper: FastRetrySWR });

    await waitFor(() => expect(result.current.isError).toBe(true));
    await waitFor(() => expect(result.current.isLoading).toBe(true));
    expect(result.current.isError).toBe(true);
  });

  it("다시 시도한 조회가 성공하면 isError를 끄고 session을 노출한다", async () => {
    mswServer.use(
      http.get("http://localhost/api/auth/me", failAuthRequest, { once: true }),
    );

    const { result } = renderHook(() => useAuth(), { wrapper: FastRetrySWR });

    await waitFor(() => expect(result.current.isError).toBe(true));
    await waitFor(() => expect(result.current.session).toEqual(session));
    expect(result.current.isError).toBe(false);
  });

  it("응답이 도착하기 전엔 isLoading:true이고 session은 null이다", () => {
    const { result } = renderHook(() => useAuth(), { wrapper: TestSWR });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.session).toBeNull();
  });
});
