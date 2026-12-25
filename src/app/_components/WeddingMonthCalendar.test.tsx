import { render, screen } from "@testing-library/react";
import { it, expect, vi, afterEach } from "vitest";
import { WeddingMonthCalendar } from "./WeddingMonthCalendar";

vi.mock("@/client/hooks/useCountdown", () => ({
  useCountdown: () => ({
    countdown: { days: 75, hour: 2, min: 0, sec: 0 },
    message: "예식까지",
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

// 강조한 날짜는 화면에서 배경색으로만 구별되므로 class로 관찰한다.
const listHighlightedDays = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll("li.bg-primary"),
    (cell) => cell.textContent,
  );

it("예식 일시를 한국 시간으로 표시하고 남은 날을 보여준다", () => {
  render(<WeddingMonthCalendar date={new Date("2026-11-15T05:00:00Z")} />);
  expect(screen.getByText("2026. 11. 15")).toBeInTheDocument();
  expect(screen.getByText("일요일 오후 2시 00분")).toBeInTheDocument();
  expect(screen.getByText("75")).toBeInTheDocument();
});

it("실행 환경이 UTC여도 오전 9시 전 예식은 한국 날짜를 강조한다", () => {
  vi.stubEnv("TZ", "UTC");
  expect(new Date().getTimezoneOffset()).toBe(0);

  const { container } = render(
    <WeddingMonthCalendar date={new Date("2026-12-24T23:00:00.000Z")} />,
  );

  expect(listHighlightedDays(container)).toEqual(["25"]);
});

it("실행 환경이 UTC여도 1일 오전 예식은 한국 시간의 달력을 보여준다", () => {
  vi.stubEnv("TZ", "UTC");
  expect(new Date().getTimezoneOffset()).toBe(0);

  const { container } = render(
    <WeddingMonthCalendar date={new Date("2026-12-31T23:00:00.000Z")} />,
  );

  // 2027년 1월 1일은 금요일이라 요일 머리글 7칸 뒤에 빈칸이 5개 온다.
  const dayCells = screen
    .getAllByRole("listitem")
    .slice(7)
    .map((cell) => cell.textContent);
  expect(dayCells.slice(0, 6)).toEqual(["", "", "", "", "", "1"]);
  expect(dayCells).toHaveLength(36);
  expect(listHighlightedDays(container)).toEqual(["1"]);
});

it("실행 환경이 로스앤젤레스여도 한국 날짜를 강조한다", () => {
  vi.stubEnv("TZ", "America/Los_Angeles");
  expect(new Date("2026-12-25T04:00:00.000Z").getTimezoneOffset()).toBe(480);

  const { container } = render(
    <WeddingMonthCalendar date={new Date("2026-12-25T04:00:00.000Z")} />,
  );

  expect(listHighlightedDays(container)).toEqual(["25"]);
});
