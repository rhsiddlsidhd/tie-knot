import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DateField } from "./DateField";

describe("DateField", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("defaultValue가 없으면 placeholder를 보여준다", () => {
    render(
      <DateField id="weddingDate" name="weddingDate">
        예식일
      </DateField>,
    );

    expect(screen.getByText("날짜를 선택하세요")).toBeInTheDocument();
    expect(screen.getByText("예식일")).toBeInTheDocument();
  });

  it("defaultValue가 있으면 포맷된 날짜를 보여준다", () => {
    render(
      <DateField
        id="weddingDate"
        name="weddingDate"
        defaultValue={new Date("2026-05-01")}
      >
        예식일
      </DateField>,
    );

    expect(screen.getByText("2026년 5월 1일")).toBeInTheDocument();
  });

  it("defaultValue가 없으면 hidden input 값이 빈 문자열이다", () => {
    const { container } = render(
      <DateField id="weddingDate" name="weddingDate">
        예식일
      </DateField>,
    );

    const hiddenInput = container.querySelector(
      'input[name="weddingDate"]',
    ) as HTMLInputElement;
    expect(hiddenInput.value).toBe("");
  });

  it("달력에서 선택한 날짜가 버튼 텍스트와 hidden input 값에 반영된다", async () => {
    // 선택한 날짜가 없으면 달력은 오늘이 속한 달로 열린다.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 4, 10) });
    const user = userEvent.setup();
    const { container } = render(
      <DateField id="weddingDate" name="weddingDate">
        예식일
      </DateField>,
    );

    await user.click(screen.getByText("날짜를 선택하세요"));
    await user.click(
      await screen.findByRole("button", { name: /May 15th, 2026/ }),
    );

    expect(screen.getByText("2026년 5월 15일")).toBeInTheDocument();
    const hiddenInput = container.querySelector(
      'input[name="weddingDate"]',
    ) as HTMLInputElement;
    expect(hiddenInput.value).toBe("2026-05-15");
  });

  it("저장된 날짜가 있으면 달력이 그 날짜의 달로 열린다", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 4, 10) });
    const user = userEvent.setup();
    render(
      <DateField
        id="weddingDate"
        name="weddingDate"
        defaultValue={new Date(2026, 8, 20)}
      >
        예식일
      </DateField>,
    );

    await user.click(screen.getByText("2026년 9월 20일"));

    expect(await screen.findByRole("grid")).toHaveAccessibleName(
      "September 2026",
    );
  });

  it("defaultValue가 리렌더 중 바뀌면 값이 재동기화된다", () => {
    const { rerender } = render(
      <DateField
        id="weddingDate"
        name="weddingDate"
        defaultValue={new Date("2026-05-01")}
      >
        예식일
      </DateField>,
    );

    expect(screen.getByText("2026년 5월 1일")).toBeInTheDocument();

    rerender(
      <DateField
        id="weddingDate"
        name="weddingDate"
        defaultValue={new Date("2026-09-10")}
      >
        예식일
      </DateField>,
    );

    expect(screen.getByText("2026년 9월 10일")).toBeInTheDocument();
  });

  it("같은 시각의 새 Date로 리렌더하면 고른 날짜를 유지한다", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(
      <DateField
        id="weddingDate"
        name="weddingDate"
        defaultValue={new Date(2026, 4, 1)}
      >
        예식일
      </DateField>,
    );
    await user.click(screen.getByText("2026년 5월 1일"));
    await user.click(
      await screen.findByRole("button", { name: /May 15th, 2026/ }),
    );

    rerender(
      <DateField
        id="weddingDate"
        name="weddingDate"
        defaultValue={new Date(2026, 4, 1)}
      >
        예식일
      </DateField>,
    );

    expect(container.querySelector('input[name="weddingDate"]')).toHaveValue(
      "2026-05-15",
    );
  });

  it("저장된 날짜가 늦게 도착하면 그 날짜로 채운다", () => {
    const { container, rerender } = render(
      <DateField id="weddingDate" name="weddingDate">
        예식일
      </DateField>,
    );

    rerender(
      <DateField
        id="weddingDate"
        name="weddingDate"
        defaultValue={new Date(2026, 4, 1)}
      >
        예식일
      </DateField>,
    );

    expect(container.querySelector('input[name="weddingDate"]')).toHaveValue(
      "2026-05-01",
    );
  });
});
