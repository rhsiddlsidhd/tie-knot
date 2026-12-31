import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { pathnameMock } = vi.hoisted(() => ({
  pathnameMock: vi.fn(() => "/admin"),
}));
vi.mock("next/navigation", () => ({
  usePathname: pathnameMock,
}));

import { NAVIGATION_BY_TYPE } from "@/domain/navigation";
import { Sheet, SheetContent } from "@/ui/components/ui/sheet";
import { SheetNavigationList } from "./SheetNavigationList";

const admin = NAVIGATION_BY_TYPE.ADMIN;
const main = NAVIGATION_BY_TYPE.MAIN;

// SheetClose는 Dialog 컨텍스트를 요구한다 — 실제 Sheet 안에서 렌더한다.
const renderInSheet = (section: typeof admin) =>
  render(
    <Sheet open>
      <SheetContent>
        <SheetNavigationList groups={section.groups} links={section.links} />
      </SheetContent>
    </Sheet>,
  );

describe("SheetNavigationList", () => {
  it("링크 항목을 href와 함께 표시한다", () => {
    pathnameMock.mockReturnValue("/admin");

    renderInSheet(admin);

    expect(screen.getByRole("link", { name: /대시보드/ })).toHaveAttribute(
      "href",
      "/admin",
    );
  });

  it("그룹 메뉴는 기본으로 접혀 있다", () => {
    pathnameMock.mockReturnValue("/admin");

    renderInSheet(admin);

    expect(
      screen.queryByRole("link", { name: "상품 목록" }),
    ).not.toBeInTheDocument();
  });

  it("그룹 메뉴를 클릭하면 하위 항목을 펼친다", async () => {
    pathnameMock.mockReturnValue("/admin");
    const user = userEvent.setup();

    renderInSheet(admin);

    await user.click(screen.getByRole("button", { name: /상품 관리/ }));

    expect(screen.getByRole("link", { name: "상품 목록" })).toHaveAttribute(
      "href",
      "/admin/products",
    );
  });

  it("그룹 없는 링크는 아코디언 바깥에 둔다", () => {
    pathnameMock.mockReturnValue("/admin");

    renderInSheet(admin);

    // 아코디언 안에 있으면 Radix가 아이템으로 수집하지 않아 방향키 순회에서 빠진다.
    expect(
      screen
        .getByRole("link", { name: /대시보드/ })
        .closest('[data-slot="accordion"]'),
    ).toBeNull();
  });

  it("경로가 같은 서브카테고리 링크만 active로 표시한다", async () => {
    pathnameMock.mockReturnValue("/products/guestbook/sub/stamp");
    const user = userEvent.setup();

    renderInSheet(main);

    await user.click(screen.getByRole("button", { name: /방명록 굿즈/ }));

    expect(screen.getByRole("link", { name: "스탬프" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "종이 방명록" }),
    ).not.toHaveAttribute("aria-current");
  });

  it.each([
    "/products/guestbook",
    "/products/guestbook/sub/stamp",
    "/products/guestbook/product-1",
  ])("%s에서는 방명록 굿즈 트리거만 active로 표시한다", (pathname) => {
    pathnameMock.mockReturnValue(pathname);

    renderInSheet(main);

    expect(screen.getByRole("button", { name: /방명록 굿즈/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("button", { name: /답례품/ })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("현재 경로와 일치하는 그룹 없는 링크를 active로 표시한다", () => {
    pathnameMock.mockReturnValue("/admin");

    renderInSheet(admin);

    const currentLinks = screen
      .getAllByRole("link")
      .filter((link) => link.hasAttribute("aria-current"));
    expect(currentLinks).toEqual([
      screen.getByRole("link", { name: /대시보드/ }),
    ]);
    expect(currentLinks[0]).toHaveAttribute("aria-current", "page");
  });

  it("/products에서는 전체 상품 링크를 active로 표시한다", () => {
    pathnameMock.mockReturnValue("/products");

    renderInSheet(main);

    expect(screen.getByRole("link", { name: /전체 상품/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("하위 경로에서는 전체 상품 링크를 active로 표시하지 않는다", () => {
    pathnameMock.mockReturnValue("/products/favor");

    renderInSheet(main);

    expect(screen.getByRole("link", { name: /전체 상품/ })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
