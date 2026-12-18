import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographySmall } from "@/ui/components/atoms/TypographySmall";

it("TypographySmall은 자식 내용을 small 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(<TypographySmall className="custom">예식 안내</TypographySmall>);
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("SMALL");
  expect(element).toHaveClass("custom");
});
