import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppError } from "@/domain/error";
import {
  routeSuccess,
  routeError,
  actionError,
  toErrorPayload,
} from "./response";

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

describe("toErrorPayload", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("AppError의 code를 status로 바꾸고 message와 errors를 담는다", () => {
    const error = new AppError(
      "VALIDATION",
      "이메일 형식이 올바르지 않습니다",
      { errors: { email: ["형식이 올바르지 않습니다"] } },
    );

    const payload = toErrorPayload(error, "Route");

    expect(payload).toEqual({
      status: 400,
      message: "이메일 형식이 올바르지 않습니다",
      errors: { email: ["형식이 올바르지 않습니다"] },
    });
  });

  it("민감 분류(INTERNAL)는 원문 대신 안전 문구로 치환한다", () => {
    const error = new AppError("INTERNAL", "DB connection refused at 10.0.0.5");

    const payload = toErrorPayload(error, "Route");

    expect(payload.message).toBe(
      "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
    );
    expect(payload.message).not.toContain("10.0.0.5");
  });

  it("민감 분류(EXTERNAL_SERVICE)도 안전 문구로 치환한다", () => {
    const error = new AppError("EXTERNAL_SERVICE", "PortOne API timeout");

    const payload = toErrorPayload(error, "Action");

    expect(payload.message).toBe(
      "외부 서비스 연동에 실패했습니다. 잠시 후 다시 시도해주세요.",
    );
  });

  it("AppError가 아닌 미확인 예외는 INTERNAL로 분류하고 안전 문구를 담는다", () => {
    const payload = toErrorPayload(new Error("unexpected"), "Action");

    expect(payload).toEqual({
      status: 500,
      message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
    });
  });

  it("cause는 로그에만 남기고 code와 함께 응답에는 싣지 않는다", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const cause = new Error("connection refused at 10.0.0.5");

    const payload = toErrorPayload(
      new AppError("INTERNAL", "상품 목록 조회에 실패했습니다.", { cause }),
      "Route",
    );

    expect(Object.keys(payload)).toEqual(["status", "message"]);
    expect(spy).toHaveBeenCalledWith(
      "[Route] INTERNAL: 상품 목록 조회에 실패했습니다.",
      cause,
    );
  });

  it("로그에 채널 구분용 logPrefix를 남긴다", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    toErrorPayload(new AppError("NOT_FOUND", "없음"), "Route");
    toErrorPayload(new Error("boom"), "Action");

    expect(spy).toHaveBeenCalledWith("[Route] NOT_FOUND: 없음");
    expect(spy).toHaveBeenCalledWith(
      "[Action] Unknown error:",
      expect.any(Error),
    );
  });
});
