import { describe, expect, it } from "vitest";
import { AppError, getFieldError, hasFieldErrors } from "./error";
import type { ApiResponse, ErrorResponse } from "./error";

describe("AppError", () => {
  it("일반 Error로도 식별되며 오류 분류와 메시지를 보존한다", () => {
    const error = new AppError("NOT_FOUND", "주문을 찾을 수 없습니다.");

    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AppError");
    expect(error.category).toBe("NOT_FOUND");
    expect(error.message).toBe("주문을 찾을 수 없습니다.");
    expect(error).not.toHaveProperty("fieldErrors");
  });

  it("검증 오류에 전달한 필드별 메시지를 모두 보존한다", () => {
    const error = new AppError("VALIDATION", "입력을 확인해주세요.", {
      email: ["이메일 형식이 올바르지 않습니다."],
      password: ["8자 이상 입력해주세요.", "숫자를 포함해주세요."],
    });

    expect(error.category).toBe("VALIDATION");
    expect(error.fieldErrors).toEqual({
      email: ["이메일 형식이 올바르지 않습니다."],
      password: ["8자 이상 입력해주세요.", "숫자를 포함해주세요."],
    });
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
        category: "VALIDATION",
        message: "입력값을 확인해주세요.",
        fieldErrors: { email: ["이메일 형식이 올바르지 않습니다."] },
      },
    };

    expect(getFieldError(state, "email")).toBe(
      "이메일 형식이 올바르지 않습니다.",
    );
  });

  it("해당 필드에 에러가 없으면 undefined를 반환한다", () => {
    const state: ApiResponse<unknown> = {
      success: false,
      error: { category: "VALIDATION", message: "입력값을 확인해주세요." },
    };

    expect(getFieldError(state, "email")).toBeUndefined();
  });
});

describe("hasFieldErrors", () => {
  it("fieldErrors가 있으면 true를 반환한다", () => {
    const error: ErrorResponse["error"] = {
      category: "VALIDATION",
      message: "입력값을 확인해주세요.",
      fieldErrors: { email: ["이메일 형식이 올바르지 않습니다."] },
    };

    expect(hasFieldErrors(error)).toBe(true);
  });

  it("fieldErrors가 없으면 false를 반환한다", () => {
    const error: ErrorResponse["error"] = {
      category: "VALIDATION",
      message: "입력값을 확인해주세요.",
    };

    expect(hasFieldErrors(error)).toBe(false);
  });

  it("fieldErrors가 빈 객체면 false를 반환한다", () => {
    const error: ErrorResponse["error"] = {
      category: "VALIDATION",
      message: "입력값을 확인해주세요.",
      fieldErrors: {},
    };

    expect(hasFieldErrors(error)).toBe(false);
  });
});
