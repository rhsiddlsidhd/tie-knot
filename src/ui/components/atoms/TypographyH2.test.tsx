import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyH2 } from "@/ui/components/atoms/TypographyH2";

it("TypographyH2은 자식 내용을 h2 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(
    <TypographyH2 id="details" className="custom">
      예식 안내
    </TypographyH2>,
  );
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("H2");
  expect(element).toHaveClass("custom");
  expect(element).toHaveAttribute("id", "details");
});
