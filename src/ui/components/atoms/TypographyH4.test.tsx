import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyH4 } from "@/ui/components/atoms/TypographyH4";

it("TypographyH4은 자식 내용을 h4 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(<TypographyH4 className="custom">예식 안내</TypographyH4>);
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("H4");
  expect(element).toHaveClass("custom");
});
