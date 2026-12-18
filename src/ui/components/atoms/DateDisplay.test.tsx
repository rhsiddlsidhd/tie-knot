import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { DateDisplay } from "@/ui/components/atoms/DateDisplay";

it("slash 형식이면 연월일을 슬래시로 구분한다", () => {
  render(<DateDisplay date="2026-03-15T12:00:00" type="slash" />);
  expect(screen.getByText("2026/3/15")).toBeInTheDocument();
});
