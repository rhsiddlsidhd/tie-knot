import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyH1 } from "@/ui/components/atoms/TypographyH1";

it("TypographyH1은 자식 내용을 h1 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(<TypographyH1 className="custom">예식 안내</TypographyH1>);
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("H1");
  expect(element).toHaveClass("custom");
});
