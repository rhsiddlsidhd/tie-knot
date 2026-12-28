import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { NavigationGroup } from "@/domain/navigation";
import { CategoryNavigationGroup } from "./CategoryNavigationGroup";
import {
  NavigationMenu,
  NavigationMenuList,
} from "@/ui/components/ui/navigation-menu";

const items: NavigationGroup[] = [
  {
    id: "invitation",
    label: "초대장",
    submenu: [
      {
        id: "invitation-all",
        label: "전체보기",
        href: "/products/invitation",
      },
      {
        id: "mobile-wedding-invitation",
        label: "모바일 청첩장",
        href: "/products/invitation/mobile-wedding-invitation",
      },
    ],
  },
];

const renderCategoryNavigationGroup = (pathname = "/") =>
  render(
    <NavigationMenu viewport={false}>
      <NavigationMenuList>
        <CategoryNavigationGroup items={items} pathname={pathname} />
      </NavigationMenuList>
    </NavigationMenu>,
  );

describe("CategoryNavigationGroup", () => {
  it("카테고리 트리거만 보이고 서브메뉴 링크는 숨겨져 있다", () => {
    renderCategoryNavigationGroup();

    expect(screen.getByRole("button", { name: "초대장" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "전체보기" }),
    ).not.toBeInTheDocument();
  });

  it("트리거를 클릭하면 전체보기·서브카테고리 링크가 나타난다", async () => {
    const user = userEvent.setup();
    renderCategoryNavigationGroup();

    await user.click(screen.getByRole("button", { name: "초대장" }));

    expect(screen.getByRole("link", { name: "전체보기" })).toHaveAttribute(
      "href",
      "/products/invitation",
    );
    expect(screen.getByRole("link", { name: "모바일 청첩장" })).toHaveAttribute(
      "href",
      "/products/invitation/mobile-wedding-invitation",
    );
  });
});
