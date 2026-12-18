import { describe, expect, it } from "vitest";
import { AppError } from "./error";

describe("AppError", () => {
  it("일반 Error로도 식별되며 오류 분류와 메시지를 보존한다", () => {
    const error = new AppError("NOT_FOUND", "주문을 찾을 수 없습니다.");

    expect(error).toBeInstanceOf(AppError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AppError");
    expect(error.category).toBe("NOT_FOUND");
    expect(error.message).toBe("주문을 찾을 수 없습니다.");
    expect(error.fieldErrors).toBeUndefined();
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
