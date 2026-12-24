import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarProvider } from "@/ui/components/ui/sidebar";

import { SidebarNavigationMenu } from "@/ui/components/organisms/SidebarNavigationMenu";

const menuTree = (
  type: "ADMIN" | "MY_PROFILE" | "MY_ORDER",
  {
    open = true,
    pathname = "/admin",
  }: { open?: boolean; pathname?: string } = {},
) => (
  <SidebarProvider isMobile={false} defaultOpen={open}>
    <SidebarNavigationMenu type={type} pathname={pathname} />
  </SidebarProvider>
);

const renderMenu = (...args: Parameters<typeof menuTree>) =>
  render(menuTree(...args));

describe("SidebarNavigationMenu", () => {
  it("링크 항목을 href와 함께 표시한다", () => {
    renderMenu("ADMIN");

    expect(screen.getByRole("link", { name: /대시보드/ })).toHaveAttribute(
      "href",
      "/admin",
    );
  });

  it("관리자 링크와 그룹에 해당 메뉴 아이콘을 표시한다", () => {
    renderMenu("ADMIN");
    expect(
      screen.getByRole("link", { name: "대시보드" }).querySelector("svg"),
    ).toHaveClass("lucide-layout-dashboard");
    expect(
      screen.getByRole("button", { name: "상품 관리" }).querySelector("svg"),
    ).toHaveClass("lucide-package");
  });

  it("그룹 메뉴는 기본으로 접혀 있다", () => {
    renderMenu("ADMIN");

    expect(
      screen.queryByRole("link", { name: "상품 목록" }),
    ).not.toBeInTheDocument();
  });

  it("그룹 버튼을 클릭하면 하위 항목을 노출한다", async () => {
    const user = userEvent.setup();
    renderMenu("ADMIN");

    await user.click(screen.getByRole("button", { name: /상품 관리/ }));

    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
  });

  it("현재 경로와 일치하는 링크에 active 상태를 표시한다", () => {
    renderMenu("ADMIN");

    const activeLink = screen.getByRole("link", { name: /대시보드/ });
    expect(activeLink).toHaveAttribute("data-active", "true");
  });

  it("collapse(icon) 상태에서도 메뉴 버튼에 tooltip 텍스트가 접근 가능한 형태로 존재한다", async () => {
    const user = userEvent.setup();
    renderMenu("ADMIN", { open: false });

    const dashboardLink = screen.getByRole("link", { name: /대시보드/ });
    await user.hover(dashboardLink);

    expect(await screen.findAllByText("대시보드")).not.toHaveLength(0);
  });

  it("collapse(icon) 상태에서 그룹 버튼을 클릭하면 Popover로 하위 항목을 노출한다", async () => {
    const user = userEvent.setup();
    renderMenu("ADMIN", { open: false });

    await user.click(screen.getByRole("button", { name: /상품 관리/ }));

    expect(
      await screen.findByRole("link", { name: "상품 목록" }),
    ).toHaveAttribute("href", "/admin/products");
    expect(screen.getByRole("link", { name: "상품 등록" })).toHaveAttribute(
      "href",
      "/admin/products/new",
    );
  });

  it("현재 경로가 그룹 하위 메뉴면 그 그룹을 펼치고 해당 메뉴만 active로 표시한다", () => {
    renderMenu("ADMIN", { pathname: "/admin/products" });

    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "data-active",
      "true",
    );
    expect(screen.getByRole("link", { name: /대시보드/ })).toHaveAttribute(
      "data-active",
      "false",
    );
  });

  it("하위 경로에서는 가장 길게 일치하는 메뉴 하나만 active로 표시한다", () => {
    renderMenu("ADMIN", { pathname: "/admin/products/new" });

    expect(screen.getByRole("link", { name: "상품 등록" })).toHaveAttribute(
      "data-active",
      "true",
    );
    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "data-active",
      "false",
    );
  });

  it("메뉴에 없는 하위 경로는 가장 가까운 상위 메뉴를 active로 표시한다", () => {
    renderMenu("ADMIN", {
      pathname: "/admin/premium-features/feature-1/products",
    });

    expect(
      screen.getByRole("link", { name: "프리미엄 기능 목록" }),
    ).toHaveAttribute("data-active", "true");
  });

  it("삭제된 상품 경로에서는 별도 메뉴인 휴지통 링크를 active로 표시한다", () => {
    renderMenu("ADMIN", { pathname: "/admin/deleted-products" });

    const deletedProductsLink = screen.getByRole("link", { name: "휴지통" });
    expect(deletedProductsLink).toHaveAttribute(
      "href",
      "/admin/deleted-products",
    );
    expect(deletedProductsLink).toHaveAttribute("data-active", "true");
    expect(deletedProductsLink.querySelector("svg")).toHaveClass(
      "lucide-trash-2",
    );
  });

  it("경로 일부만 겹치는 메뉴는 active로 표시하지 않는다", () => {
    renderMenu("ADMIN", { pathname: "/admin/products-archive" });

    expect(
      screen.queryByRole("link", { name: "상품 목록" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /대시보드/ })).toHaveAttribute(
      "data-active",
      "true",
    );
  });

  it("collapse(icon) 상태에서는 현재 메뉴가 속한 그룹 버튼을 active로 표시한다", () => {
    renderMenu("ADMIN", { open: false, pathname: "/admin/products" });

    expect(screen.getByRole("button", { name: /상품 관리/ })).toHaveAttribute(
      "data-active",
      "true",
    );
    expect(
      screen.getByRole("button", { name: /프리미엄 기능 관리/ }),
    ).toHaveAttribute("data-active", "false");
  });

  it("다른 그룹의 메뉴로 이동하면 그 그룹을 펼친다", () => {
    const { rerender } = render(menuTree("ADMIN"));
    expect(
      screen.queryByRole("link", { name: "상품 목록" }),
    ).not.toBeInTheDocument();

    rerender(menuTree("ADMIN", { pathname: "/admin/products" }));

    expect(screen.getByRole("link", { name: "상품 목록" })).toBeVisible();
  });

  it("현재 메뉴가 속한 그룹도 접을 수 있다", async () => {
    const user = userEvent.setup();
    renderMenu("ADMIN", { pathname: "/admin/products" });

    await user.click(screen.getByRole("button", { name: /상품 관리/ }));

    expect(
      screen.queryByRole("link", { name: "상품 목록" }),
    ).not.toBeInTheDocument();
  });

  it("계정 메뉴에서도 하위 경로의 상위 메뉴를 active로 표시한다", () => {
    renderMenu("MY_ORDER", { pathname: "/my-orders/order-1" });

    expect(screen.getByRole("link", { name: "주문 목록" })).toHaveAttribute(
      "data-active",
      "true",
    );
  });
});
