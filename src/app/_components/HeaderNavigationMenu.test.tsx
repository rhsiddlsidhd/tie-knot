import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { pathnameMock } = vi.hoisted(() => ({
  pathnameMock: vi.fn(() => "/"),
}));
vi.mock("next/navigation", () => ({ usePathname: pathnameMock }));

import { HeaderNavigationMenu } from "./HeaderNavigationMenu";

const renderMenu = (type: "MAIN" | "ADMIN", pathname: string) => {
  pathnameMock.mockReturnValue(pathname);
  render(<HeaderNavigationMenu type={type} />);
};

// 현재 위치로 표시한 메뉴의 이름이다.
const listCurrentLabels = () =>
  [...screen.getAllByRole("link"), ...screen.getAllByRole("button")]
    .filter((element) => element.hasAttribute("aria-current"))
    .map((element) => element.textContent?.trim());

describe("HeaderNavigationMenu의 쇼핑 메뉴", () => {
  it("카테고리는 버튼으로, 전체 상품과 고객 센터는 링크로 보여준다", () => {
    renderMenu("MAIN", "/");

    const menu = within(screen.getByRole("list", { name: "카테고리" }));
    expect(
      menu.getAllByRole("button").map((button) => button.textContent?.trim()),
    ).toEqual(["초대장", "답례품", "웨딩소품", "방명록 굿즈", "예식 용품"]);
    expect(
      menu.getAllByRole("link").map((link) => link.textContent?.trim()),
    ).toEqual(["전체 상품", "고객 센터"]);
    expect(menu.getByRole("link", { name: "전체 상품" })).toHaveAttribute(
      "href",
      "/products",
    );
    expect(menu.getByRole("link", { name: "고객 센터" })).toHaveAttribute(
      "href",
      "/support",
    );
  });

  it("카테고리를 누르면 서브카테고리 링크가 나타난다", async () => {
    const user = userEvent.setup();
    renderMenu("MAIN", "/");

    await user.click(screen.getByRole("button", { name: "방명록 굿즈" }));

    expect(screen.getByRole("link", { name: "종이 방명록" })).toHaveAttribute(
      "href",
      "/products/guestbook/sub/paper-guestbook",
    );
  });

  it.each([
    ["/support", ["고객 센터"]],
    ["/support/faq", []],
    ["/products", ["전체 상품"]],
    ["/products/favor", ["답례품"]],
    ["/products/guestbook", ["방명록 굿즈"]],
    ["/products/guestbook/sub/stamp", ["방명록 굿즈"]],
    ["/products/guestbook/product-1", ["방명록 굿즈"]],
    ["/products/guestbookx", []],
  ])("%s에서는 %j 메뉴만 현재 위치로 표시한다", (pathname, labels) => {
    renderMenu("MAIN", pathname);

    expect(listCurrentLabels()).toEqual(labels);
  });

  it("펼친 목록에서는 경로가 같은 소분류 링크만 현재 화면으로 표시한다", async () => {
    const user = userEvent.setup();
    renderMenu("MAIN", "/products/guestbook/sub/stamp");

    await user.click(screen.getByRole("button", { name: "방명록 굿즈" }));

    expect(screen.getByRole("link", { name: "스탬프" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "종이 방명록" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("1024px 미만에서는 메뉴를 display로 숨긴다", () => {
    renderMenu("MAIN", "/");

    expect(screen.getByRole("navigation", { hidden: true })).toHaveClass(
      "hidden",
      "lg:flex",
    );
  });
});

describe("HeaderNavigationMenu의 관리자 메뉴", () => {
  it("메뉴 5개를 정해진 순서로 보여준다", () => {
    renderMenu("ADMIN", "/admin");

    expect(
      within(screen.getByRole("list", { name: "관리자 메뉴" }))
        .getAllByRole("listitem")
        .map((item) => item.textContent?.trim()),
    ).toEqual(["대시보드", "상품 관리", "주문 관리", "리뷰 관리", "회원 관리"]);
  });

  it("화면 너비에 따라 메뉴를 숨기지 않는다", () => {
    renderMenu("ADMIN", "/admin");

    expect(screen.getByRole("navigation")).not.toHaveClass("hidden");
  });

  it.each([
    ["상품 관리", "상품 목록", "/admin/products"],
    ["상품 관리", "상품 등록", "/admin/products/new"],
  ])("%s를 누르면 %s 링크가 나타난다", async (group, name, href) => {
    const user = userEvent.setup();
    renderMenu("ADMIN", "/admin");

    await user.click(screen.getByRole("button", { name: group }));

    expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
  });

  it.each([
    ["/admin", "대시보드"],
    ["/admin/orders", "주문 관리"],
    ["/admin/products/new", "상품 관리"],
    ["/admin/products/product-1/edit", "상품 관리"],
    ["/admin/deleted-products", "상품 관리"],
  ])("%s에서는 %s만 현재 위치로 표시한다", (pathname, label) => {
    renderMenu("ADMIN", pathname);

    expect(listCurrentLabels()).toEqual([label]);
  });

  it("펼친 목록에서는 현재 화면의 링크만 강조한다", async () => {
    const user = userEvent.setup();
    renderMenu("ADMIN", "/admin/products/new");

    await user.click(screen.getByRole("button", { name: "상품 관리" }));

    const currentLink = screen.getByRole("link", { name: "상품 등록" });
    expect(currentLink).toHaveAttribute("aria-current", "page");
    expect(currentLink).toHaveClass("bg-accent/50");
    const otherLink = screen.getByRole("link", { name: "상품 목록" });
    expect(otherLink).not.toHaveAttribute("aria-current");
    expect(otherLink).not.toHaveClass("bg-accent/50");
  });
});
