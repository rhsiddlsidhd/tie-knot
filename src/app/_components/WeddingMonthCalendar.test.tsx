import { render, screen } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { WeddingMonthCalendar } from "./WeddingMonthCalendar";

vi.mock("@/client/hooks/useCountdown", () => ({
  useCountdown: () => ({
    countdown: { days: 75, hour: 2, min: 0, sec: 0 },
    message: "예식까지",
  }),
}));
it("예식 일시를 한국 시간으로 표시하고 남은 날을 보여준다", () => {
  render(<WeddingMonthCalendar date={new Date("2026-11-15T05:00:00Z")} />);
  expect(screen.getByText("2026. 11. 15")).toBeInTheDocument();
  expect(screen.getByText("일요일 오후 2시 00분")).toBeInTheDocument();
  expect(screen.getByText("75")).toBeInTheDocument();
});
