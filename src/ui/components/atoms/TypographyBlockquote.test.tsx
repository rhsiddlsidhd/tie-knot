import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TypographyBlockquote } from "@/ui/components/atoms/TypographyBlockquote";

it("TypographyBlockquote은 자식 내용을 blockquote 요소로 표시하고 지정한 클래스를 적용한다", () => {
  render(
    <TypographyBlockquote className="custom">예식 안내</TypographyBlockquote>,
  );
  const element = screen.getByText("예식 안내");
  expect(element.tagName).toBe("BLOCKQUOTE");
  expect(element).toHaveClass("custom");
});
