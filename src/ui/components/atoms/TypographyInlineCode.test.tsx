import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyInlineCode } from "@/ui/components/atoms/TypographyInlineCode";

it("TypographyInlineCode은 자식 내용을 code 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(
    <TypographyInlineCode className="custom">예식 안내</TypographyInlineCode>,
  );
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("CODE");
  expect(element).toHaveClass("custom");
});
