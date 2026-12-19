import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyEyebrow } from "@/ui/components/atoms/TypographyEyebrow";

it("TypographyEyebrow은 자식 내용을 p 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(<TypographyEyebrow className="custom">예식 안내</TypographyEyebrow>);
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("P");
  expect(element).toHaveClass("custom");
});
