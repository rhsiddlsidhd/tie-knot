import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { UnavailableProductNotice } from "./UnavailableProductNotice";

it("주문할 수 없다고 알리고 전체 상품으로 가는 링크를 보여준다", () => {
  render(<UnavailableProductNotice />);

  expect(screen.getByText("주문할 수 없는 상품입니다")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "전체 상품 보기" })).toHaveAttribute(
    "href",
    "/products",
  );
});
