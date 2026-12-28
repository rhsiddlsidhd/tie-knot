import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SubCategories } from "./SubCategories";

describe("SubCategories", () => {
  it.each([
    [
      "모바일 청첩장",
      "/products/invitation?subCategory=mobile-wedding-invitation",
    ],
    ["캔들", "/products/favor?subCategory=candle"],
    ["링필로우", "/products/accessory?subCategory=ring-pillow"],
    ["종이 방명록", "/products/guestbook?subCategory=paper-guestbook"],
    ["예식 문서 케이스", "/products/ceremony?subCategory=document-case"],
  ])("%s 링크는 자기 카테고리의 목록으로 이동한다", (name, href) => {
    render(<SubCategories />);

    expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
  });

  it("카테고리 둘러보기라는 이름의 영역으로 보여준다", () => {
    render(<SubCategories />);

    expect(
      screen.getByRole("region", { name: "카테고리 둘러보기" }),
    ).toBeInTheDocument();
  });
});
