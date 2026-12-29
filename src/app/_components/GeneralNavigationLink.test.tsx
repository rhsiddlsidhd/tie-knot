import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import type { NavigationItem } from "@/domain/navigation";
import { GeneralNavigationLink } from "./GeneralNavigationLink";
import {
  NavigationMenu,
  NavigationMenuList,
} from "@/ui/components/ui/navigation-menu";

const item: NavigationItem = {
  id: "support",
  label: "고객 센터",
  href: "/support",
};

const renderGeneralNavigationLink = (activeHref = "/") =>
  render(
    <NavigationMenu viewport={false}>
      <NavigationMenuList>
        <GeneralNavigationLink item={item} activeHref={activeHref} />
      </NavigationMenuList>
    </NavigationMenu>,
  );

describe("GeneralNavigationLink", () => {
  it("항목을 href가 있는 링크로 바로 보여준다", () => {
    renderGeneralNavigationLink();

    expect(screen.getByRole("link", { name: "고객 센터" })).toHaveAttribute(
      "href",
      "/support",
    );
  });

  it("현재 경로와 일치하는 링크에 active 상태를 표시한다", () => {
    renderGeneralNavigationLink("/support");

    expect(screen.getByRole("link", { name: "고객 센터" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  // Radix가 넣는 data-active는 빈 값이라 원본의 data-[active=true] 스타일이 적용되지 않는다.
  it("현재 경로와 일치하는 링크만 배경으로 강조한다", () => {
    const { unmount } = renderGeneralNavigationLink("/support");
    expect(screen.getByRole("link", { name: "고객 센터" })).toHaveClass(
      "bg-accent/50",
    );
    unmount();

    renderGeneralNavigationLink("/");
    expect(screen.getByRole("link", { name: "고객 센터" })).not.toHaveClass(
      "bg-accent/50",
    );
  });
});
