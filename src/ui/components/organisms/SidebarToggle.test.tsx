import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { SidebarProvider } from "@/ui/components/ui/sidebar";
import { SidebarToggle } from "@/ui/components/organisms/SidebarToggle";

describe("SidebarToggle", () => {
  it("숨김 대상이 아닌 경로 segment마다 navigation 라벨로 breadcrumb 링크를 표시한다", () => {
    render(
      <SidebarProvider isMobile={false}>
        <SidebarToggle pathname="/admin/products/new" />
      </SidebarProvider>,
    );

    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
    expect(screen.getByRole("link", { name: "상품 등록" })).toHaveAttribute(
      "href",
      "/admin/products/new",
    );
  });

  it("메뉴에 없는 휴지통 경로도 화면 제목으로 breadcrumb을 표시한다", () => {
    render(
      <SidebarProvider isMobile={false}>
        <SidebarToggle pathname="/admin/deleted-products" />
      </SidebarProvider>,
    );

    expect(screen.getByRole("link", { name: "휴지통" })).toHaveAttribute(
      "href",
      "/admin/deleted-products",
    );
  });

  it("admin처럼 숨김 대상 segment는 breadcrumb에 표시하지 않는다", () => {
    render(
      <SidebarProvider isMobile={false}>
        <SidebarToggle pathname="/admin/products/new" />
      </SidebarProvider>,
    );

    expect(
      screen.queryByRole("link", { name: "ADMIN" }),
    ).not.toBeInTheDocument();
  });
});
