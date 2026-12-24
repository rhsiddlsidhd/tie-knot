import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppError } from "@/domain/error";
import { routeSuccess, routeError, actionError } from "./response";

describe("routeSuccess", () => {
  it("success:true와 data를 담아 200으로 응답한다", async () => {
    const res = routeSuccess({ id: "1" });

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      success: true,
      data: { id: "1" },
    });
  });

  it("status를 지정하면 그 값을 쓴다", () => {
    const res = routeSuccess({ id: "1" }, 201);
    expect(res.status).toBe(201);
  });
});

describe("routeError", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("AppError의 status를 HTTP 상태와 본문에 똑같이 담는다", async () => {
    const res = routeError(
      new AppError("NOT_FOUND", "상품을 찾을 수 없습니다"),
    );

    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({
      success: false,
      error: {
        status: 404,
        message: "상품을 찾을 수 없습니다",
      },
    });
  });

  it("미확인 예외는 500 INTERNAL로 응답한다", async () => {
    const res = routeError(new Error("db down"));

    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({
      success: false,
      error: {
        status: 500,
        message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
      },
    });
  });
});

describe("actionError", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("필드 오류가 없으면 Action 오류에서 errors를 생략한다", () => {
    const result = actionError(new AppError("NOT_FOUND", "주문이 없습니다."));
    expect(result.error).not.toHaveProperty("errors");
  });

  it("AppError를 { success:false, error: ErrorPayload }로 번역한다", () => {
    const result = actionError(
      new AppError("VALIDATION", "입력값을 확인해주세요", {
        errors: { email: ["형식이 올바르지 않습니다"] },
      }),
    );

    expect(result).toEqual({
      success: false,
      error: {
        status: 400,
        message: "입력값을 확인해주세요",
        errors: { email: ["형식이 올바르지 않습니다"] },
      },
    });
  });

  it("미확인 예외는 INTERNAL 안전 문구로 번역한다", () => {
    const result = actionError(new Error("unexpected"));

    expect(result).toEqual({
      success: false,
      error: {
        status: 500,
        message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
      },
    });
  });
});

describe("오류 로그", () => {
  it("원문과 cause를 채널 이름과 함께 로그에 남기고 응답에는 싣지 않는다", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const cause = new Error("connection refused at 10.0.0.5");
    const error = new AppError("INTERNAL", "상품 목록 조회에 실패했습니다.", {
      cause,
    });

    const body = await routeError(error).json();
    const result = actionError(error);

    expect(Object.keys(body.error)).toEqual(["status", "message"]);
    expect(result.error).toEqual(body.error);
    for (const prefix of ["Route", "Action"]) {
      expect(spy).toHaveBeenCalledWith(
        `[${prefix}] INTERNAL: 상품 목록 조회에 실패했습니다.`,
        cause,
      );
    }
  });

  it("앱 오류는 종류와 문구를, 미확인 예외는 원본을 남긴다", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const unknownError = new Error("boom");

    routeError(new AppError("NOT_FOUND", "없음"));
    actionError(unknownError);

    expect(spy).toHaveBeenCalledWith("[Route] NOT_FOUND: 없음");
    expect(spy).toHaveBeenCalledWith("[Action] Unknown error:", unknownError);
  });
});
