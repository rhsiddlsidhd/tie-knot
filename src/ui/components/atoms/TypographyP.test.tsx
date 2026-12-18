import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyP } from "@/ui/components/atoms/TypographyP";

it("TypographyP은 자식 내용을 p 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(<TypographyP className="custom">예식 안내</TypographyP>);
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("P");
  expect(element).toHaveClass("custom");
});
