import { expect, it } from "vitest";
import { formatDateTime } from "./format-date-time";

it("주문과 결제 내역의 날짜와 시각을 분 단위로 표시한다", () => {
  const time = new Date(2026, 0, 2, 9, 5, 30);
  expect(formatDateTime(time)).toBe("2026.01.02 09:05");
  expect(formatDateTime(time.toISOString())).toBe("2026.01.02 09:05");
});
