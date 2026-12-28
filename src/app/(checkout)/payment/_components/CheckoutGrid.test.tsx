import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CheckoutGrid } from "./CheckoutGrid";

it("문서 순서는 폼이 먼저이고 모바일에서만 요약을 위로 올린다", () => {
  render(
    <CheckoutGrid summary={<p>주문 요약</p>}>
      <p>결제 폼</p>
    </CheckoutGrid>,
  );

  const summary = screen.getByText("주문 요약");
  expect(
    screen.getByText("결제 폼").compareDocumentPosition(summary) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(summary.parentElement).toHaveClass("order-first", "lg:order-none");
});
