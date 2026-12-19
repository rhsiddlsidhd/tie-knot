import { expect, it, vi } from "vitest";
import { generateUid } from "./id";

it("주문 번호에 UTC 날짜와 난수의 36진수 앞 여섯 자리를 붙인다", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T23:30:00Z"));
  vi.spyOn(Math, "random").mockReturnValue(0.123456);
  try {
    expect(generateUid("ORDER")).toBe("ORDER-20260101-4fzyo8");
  } finally {
    vi.restoreAllMocks();
    vi.useRealTimers();
  }
});
