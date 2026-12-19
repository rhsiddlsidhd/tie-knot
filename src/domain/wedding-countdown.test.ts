import { expect, it } from "vitest";
import {
  calculateCountdown,
  updateCountdownMessage,
} from "./wedding-countdown";
it("결혼식까지 하루 미만이면 남은 시간 중 가장 큰 단위를 안내한다", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  const weddingDate = new Date("2026-01-01T02:30:05Z");
  expect(calculateCountdown({ weddingDate, now })).toEqual({
    days: 0,
    hour: 2,
    min: 30,
    sec: 5,
  });
  expect(updateCountdownMessage(weddingDate, now)).toBe(
    "결혼식까지 2시간 남았습니다",
  );
});
