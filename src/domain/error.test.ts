import { describe, expect, it } from "vitest";
import {
  AppError,
  getFieldError,
  hasFieldErrors,
  toErrorPayload,
} from "./error";
import type { ApiResponse, ErrorResponse } from "./error";

describe("AppError", () => {
  it("일반 Error로도 식별되며 오류 분류와 메시지를 보존한다", () => {
    const error = new AppError("NOT_FOUND", "주문을 찾을 수 없습니다.");

    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AppError");
    expect(error.code).toBe("NOT_FOUND");
    expect(error.message).toBe("주문을 찾을 수 없습니다.");
    expect(error).not.toHaveProperty("errors");
  });

  it("검증 오류에 전달한 필드별 메시지를 모두 보존한다", () => {
    const error = new AppError("VALIDATION", "입력을 확인해주세요.", {
      errors: {
        email: ["이메일 형식이 올바르지 않습니다."],
        password: ["8자 이상 입력해주세요.", "숫자를 포함해주세요."],
      },
    });

    expect(error.code).toBe("VALIDATION");
    expect(error.errors).toEqual({
      email: ["이메일 형식이 올바르지 않습니다."],
      password: ["8자 이상 입력해주세요.", "숫자를 포함해주세요."],
    });
  });
});

describe("AppError의 status와 cause", () => {
  it.each([
    ["VALIDATION", 400],
    ["UNAUTHENTICATED", 401],
    ["FORBIDDEN", 403],
    ["NOT_FOUND", 404],
    ["INTERNAL", 500],
    ["EXTERNAL_SERVICE", 502],
  ] as const)("%s의 status는 %i이다", (code, status) => {
    expect(new AppError(code, "실패").status).toBe(status);
  });

  it("원본 오류를 cause로 보존하고, 없으면 만들지 않는다", () => {
    const cause = new Error("db down");

    expect(new AppError("INTERNAL", "조회 실패", { cause }).cause).toBe(cause);
    expect(new AppError("INTERNAL", "조회 실패")).not.toHaveProperty("cause");
  });
});

describe("getFieldError", () => {
  it("state가 null이면 undefined를 반환한다", () => {
    expect(getFieldError(null, "email")).toBeUndefined();
  });

  it("state가 성공이면 undefined를 반환한다", () => {
    const state: ApiResponse<{ message: string }> = {
      success: true,
      data: { message: "ok" },
    };

    expect(getFieldError(state, "email")).toBeUndefined();
  });

  it("해당 필드의 첫 번째 에러 메시지를 반환한다", () => {
    const state: ApiResponse<unknown> = {
      success: false,
      error: {
        status: 400,
        message: "입력값을 확인해주세요.",
        errors: { email: ["이메일 형식이 올바르지 않습니다."] },
      },
    };

    expect(getFieldError(state, "email")).toBe(
      "이메일 형식이 올바르지 않습니다.",
    );
  });

  it("해당 필드에 에러가 없으면 undefined를 반환한다", () => {
    const state: ApiResponse<unknown> = {
      success: false,
      error: { status: 400, message: "입력값을 확인해주세요." },
    };

    expect(getFieldError(state, "email")).toBeUndefined();
  });
});

describe("hasFieldErrors", () => {
  it("errors가 있으면 true를 반환한다", () => {
    const error: ErrorResponse["error"] = {
      status: 400,
      message: "입력값을 확인해주세요.",
      errors: { email: ["이메일 형식이 올바르지 않습니다."] },
    };

    expect(hasFieldErrors(error)).toBe(true);
  });

  it("errors가 없으면 false를 반환한다", () => {
    const error: ErrorResponse["error"] = {
      status: 400,
      message: "입력값을 확인해주세요.",
    };

    expect(hasFieldErrors(error)).toBe(false);
  });

  it("errors가 빈 객체면 false를 반환한다", () => {
    const error: ErrorResponse["error"] = {
      status: 400,
      message: "입력값을 확인해주세요.",
      errors: {},
    };

    expect(hasFieldErrors(error)).toBe(false);
  });
});

describe("toErrorPayload", () => {
  const INTERNAL_PAYLOAD = {
    status: 500,
    message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
  };

  it("AppError에서 status·message·errors만 꺼낸다", () => {
    const errors = { email: ["형식이 올바르지 않습니다."] };

    expect(
      toErrorPayload(
        new AppError("VALIDATION", "입력값을 확인해주세요.", { errors }),
      ),
    ).toEqual({ status: 400, message: "입력값을 확인해주세요.", errors });
  });

  it("내부 오류와 외부 서비스 오류는 원문 대신 공통 문구를 담는다", () => {
    expect(
      toErrorPayload(new AppError("INTERNAL", "refused at 10.0.0.5")),
    ).toEqual(INTERNAL_PAYLOAD);
    expect(
      toErrorPayload(new AppError("EXTERNAL_SERVICE", "PortOne timeout")),
    ).toEqual({
      status: 502,
      message: "외부 서비스 연동에 실패했습니다. 잠시 후 다시 시도해주세요.",
    });
  });

  it("API가 보낸 error 본문은 그대로 돌려준다", () => {
    const payload = {
      status: 400,
      message: "요청 값을 확인해주세요.",
      errors: { q: ["검색어는 100자 이하로 입력해주세요."] },
    };

    expect(toErrorPayload(payload)).toEqual(payload);
  });

  it.each([
    ["네트워크 오류", new TypeError("Failed to fetch")],
    [
      "status를 가진 외부 라이브러리 오류",
      Object.assign(new Error("secret"), { status: 404 }),
    ],
    ["status가 없는 객체", { message: "secret" }],
    ["message가 없는 객체", { status: 404 }],
    ["문자열", "secret"],
    ["undefined", undefined],
    ["null", null],
  ])("%s는 원문을 숨기고 내부 오류로 바꾼다", (_name, error) => {
    expect(toErrorPayload(error)).toEqual(INTERNAL_PAYLOAD);
  });
});
