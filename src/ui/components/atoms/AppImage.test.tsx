import { expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppImage } from "@/ui/components/atoms/AppImage";

it("이미지 로딩에 실패하면 대체 이미지를 표시한다", () => {
  render(<AppImage src="/product.jpg" alt="상품" />);
  const image = screen.getByRole("img", { name: "상품" });
  expect(decodeURIComponent(image.getAttribute("src") ?? "")).toContain(
    "/product.jpg",
  );
  fireEvent.error(image);
  expect(decodeURIComponent(image.getAttribute("src") ?? "")).toContain(
    "/assets/images/default/placeholder.svg",
  );
});
