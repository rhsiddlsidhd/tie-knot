import { afterEach, describe, expect, it, vi } from "vitest";
import type { ErrorPayload } from "@/domain/error";
import { fetcher } from "./fetcher";

describe("fetcher", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("성공 응답 envelope에서 data를 꺼내 반환한다", async () => {
    const data = { id: "product-1", name: "모바일 청첩장" };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ success: true, data }), {
          status: 200,
        }),
      ),
    );

    await expect(fetcher("/api/products/product-1")).resolves.toEqual(data);
  });

  it("실패 envelope을 ErrorPayload로 정규화해 throw한다", async () => {
    const error: ErrorPayload = {
      status: 404,
      message: "상품을 찾을 수 없습니다.",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ success: false, error }), {
          status: 404,
        }),
      ),
    );

    await expect(fetcher("/api/products/missing")).rejects.toEqual(error);
  });

  it("errors가 포함된 실패 envelope도 그대로 throw한다", async () => {
    const error: ErrorPayload = {
      status: 400,
      message: "입력값을 확인해주세요.",
      errors: { keyword: ["필수 항목입니다."] },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ success: false, error }), {
          status: 400,
        }),
      ),
    );

    await expect(fetcher("/api/products")).rejects.toEqual(error);
  });

  it("network 자체가 실패하면 정규화 없이 원본 에러를 그대로 전파한다", async () => {
    const networkError = new TypeError("Failed to fetch");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(networkError));

    await expect(fetcher("/api/products")).rejects.toBe(networkError);
  });

  describe("서버가 응답을 끝내지 않을 때", () => {
    // AbortSignal.timeout은 가짜 시계를 따르지 않으므로 같은 동작을 가짜 시계 위에 재현한다.
    const useFakeTimeoutSignal = () => {
      vi.useFakeTimers();
      vi.spyOn(AbortSignal, "timeout").mockImplementation((delayMs) => {
        const controller = new AbortController();
        setTimeout(
          () =>
            controller.abort(
              new DOMException("signal timed out", "TimeoutError"),
            ),
          delayMs,
        );
        return controller.signal;
      });
    };
    const waitForAbort = (signal?: AbortSignal | null) =>
      new Promise<never>((_resolve, reject) => {
        signal?.addEventListener("abort", () => reject(signal.reason));
      });

    it.each([
      {
        name: "응답이 오지 않으면",
        fetchStub: (_url: string, init?: RequestInit) =>
          waitForAbort(init?.signal),
      },
      {
        name: "응답 본문이 끝나지 않으면",
        fetchStub: async (_url: string, init?: RequestInit) => ({
          ok: true,
          json: () => waitForAbort(init?.signal),
        }),
      },
    ])("$name 5초 뒤 시간 초과 오류로 끝난다", async ({ fetchStub }) => {
      useFakeTimeoutSignal();
      vi.stubGlobal("fetch", vi.fn(fetchStub));
      const onSettled = vi.fn();
      void fetcher("/api/products").then(onSettled, onSettled);

      await vi.advanceTimersByTimeAsync(4_999);
      expect(onSettled).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(onSettled).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ name: "TimeoutError" }),
      );
    });
  });
});
