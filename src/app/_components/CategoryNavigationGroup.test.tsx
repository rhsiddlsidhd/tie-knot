import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { NavigationGroup } from "@/domain/navigation";
import { CategoryNavigationGroup } from "./CategoryNavigationGroup";
import {
  NavigationMenu,
  NavigationMenuList,
} from "@/ui/components/ui/navigation-menu";

const item: NavigationGroup = {
  id: "invitation",
  label: "초대장",
  href: "/products/invitation",
  submenu: [
    {
      id: "mobile-wedding-invitation",
      label: "모바일 청첩장",
      href: "/products/invitation/sub/mobile-wedding-invitation",
    },
  ],
};

const renderCategoryNavigationGroup = (activeHref = "/") =>
  render(
    <NavigationMenu viewport={false}>
      <NavigationMenuList>
        <CategoryNavigationGroup item={item} activeHref={activeHref} />
      </NavigationMenuList>
    </NavigationMenu>,
  );

describe("CategoryNavigationGroup", () => {
  it("카테고리 트리거만 보이고 서브메뉴 링크는 숨겨져 있다", () => {
    renderCategoryNavigationGroup();

    expect(screen.getByRole("button", { name: "초대장" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "모바일 청첩장" }),
    ).not.toBeInTheDocument();
  });

  it("트리거를 클릭하면 서브카테고리 링크가 나타난다", async () => {
    const user = userEvent.setup();
    renderCategoryNavigationGroup();

    await user.click(screen.getByRole("button", { name: "초대장" }));

    expect(screen.getByRole("link", { name: "모바일 청첩장" })).toHaveAttribute(
      "href",
      "/products/invitation/sub/mobile-wedding-invitation",
    );
  });

  it.each([
    "/products/invitation",
    "/products/invitation/sub/mobile-wedding-invitation",
    "/products/invitation/product-1",
  ])("%s에서는 트리거를 현재 위치로 표시한다", (pathname) => {
    renderCategoryNavigationGroup(pathname);

    expect(screen.getByRole("button", { name: "초대장" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("다른 화면이면 트리거를 현재 위치로 표시하지 않는다", () => {
    renderCategoryNavigationGroup("/support");

    expect(screen.getByRole("button", { name: "초대장" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  // md: 접두사가 붙은 배치만 있으면 768px보다 좁은 창에서 펼친 목록이 헤더 안에 끼어든다.
  it("창이 좁아도 펼친 목록을 헤더 위에 띄운다", async () => {
    const user = userEvent.setup();
    renderCategoryNavigationGroup();

    await user.click(screen.getByRole("button", { name: "초대장" }));

    expect(
      screen
        .getByRole("link", { name: "모바일 청첩장" })
        .closest('[data-slot="navigation-menu-content"]'),
    ).toHaveClass("absolute", "w-auto");
  });
});
