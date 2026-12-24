import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NavigationIcon } from "./NavigationIcon";

describe("NavigationIcon", () => {
  it.each([
    ["dashboard", "layout-dashboard"],
    ["products", "package"],
    ["premium-features", "star"],
    ["orders", "shopping-cart"],
    ["reviews", "message-square-text"],
    ["users", "users"],
    ["settings", "settings"],
    ["deleted-products", "trash-2"],
    ["profile", "user"],
  ])("%s에 해당하는 아이콘에 className을 적용한다", (id, icon) => {
    const { container } = render(<NavigationIcon id={id} className="size-4" />);
    expect(container.querySelector("svg")).toHaveClass(
      `lucide-${icon}`,
      "size-4",
    );
  });

  it("등록되지 않은 id에는 아무것도 렌더링하지 않는다", () => {
    const { container } = render(<NavigationIcon id="unknown" />);
    expect(container).toBeEmptyDOMElement();
  });
});
