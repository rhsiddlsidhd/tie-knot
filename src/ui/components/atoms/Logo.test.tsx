import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Logo } from "@/ui/components/atoms/Logo";

it("서비스 이름을 홈 링크로 표시한다", () => {
  render(<Logo />);
  expect(screen.getByRole("link", { name: "Tie Knot" })).toHaveAttribute(
    "href",
    "/",
  );
});
