import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SubCategoryNavigationItem } from "./SubCategoryNavigationItem";
import { INVITATION_CATEGORY } from "@/domain/product-category";

describe("SubCategoryNavigationItem", () => {
  it("모바일 청첩장(mobile-wedding-invitation) 링크를 올바른 href로 렌더한다", () => {
    render(
      <SubCategoryNavigationItem
        category={INVITATION_CATEGORY}
        subCategory="mobile-wedding-invitation"
      />,
    );

    const link = screen.getByRole("link", { name: "모바일 청첩장" });
    expect(link).toHaveAttribute(
      "href",
      "/products/invitation?subCategory=mobile-wedding-invitation",
    );
  });

  it("링필로우(ring-pillow) 링크를 올바른 href로 렌더한다 — 하이픈 유지", () => {
    render(
      <SubCategoryNavigationItem
        category="accessory"
        subCategory="ring-pillow"
      />,
    );

    const link = screen.getByRole("link", { name: "링필로우" });
    expect(link).toHaveAttribute(
      "href",
      "/products/accessory?subCategory=ring-pillow",
    );
  });

  it("아이콘 없이 라벨만 렌더한다", () => {
    const { container } = render(
      <SubCategoryNavigationItem category="favor" subCategory="candle" />,
    );

    expect(screen.getByRole("link", { name: "캔들" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });
});
