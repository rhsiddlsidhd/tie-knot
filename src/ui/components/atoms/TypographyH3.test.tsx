import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyH3 } from "@/ui/components/atoms/TypographyH3";

it("TypographyH3은 자식 내용을 h3 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(<TypographyH3 className="custom">예식 안내</TypographyH3>);
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("H3");
  expect(element).toHaveClass("custom");
});
