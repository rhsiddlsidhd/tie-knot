import { render, screen } from "@testing-library/react";
import { it, expect } from "vitest";
import { DigitalWatch } from "./DigitalWatch";

it("남은 시간과 안내를 함께 표시한다", () => {
  render(
    <DigitalWatch
      countdown={{ days: 10, hour: 7, min: 25, sec: 13 }}
      message="예식까지"
    />,
  );
  expect(screen.getByText("예식까지")).toBeInTheDocument();
  expect(screen.getByText("10")).toBeInTheDocument();
  expect(screen.getByText("13")).toBeInTheDocument();
});
