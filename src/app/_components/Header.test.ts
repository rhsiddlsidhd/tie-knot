import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { useAuthMock } = vi.hoisted(() => ({ useAuthMock: vi.fn() }));
vi.mock("@/client/hooks/useAuth", () => ({ useAuth: useAuthMock }));
vi.mock("../_hooks/useLogout", () => ({
  useLogout: () => ({ logout: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

import { Header } from "./Header";

describe("Header", () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({
      session: null,
      isLoading: false,
      isError: false,
    });
  });

  it("로고는 홈으로 이동하는 링크다", () => {
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    expect(screen.getByRole("link", { name: "Tie Knot" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("검색 아이콘은 /products/search로 이동하는 링크다", () => {
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    expect(screen.getByRole("link", { name: "상품 검색" })).toHaveAttribute(
      "href",
      "/products/search",
    );
  });

  it("메뉴 버튼 클릭 시 Sheet가 열리고 MAIN nav 링크가 보인다", async () => {
    const user = userEvent.setup();
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("link", { name: /고객 센터/ }),
    ).toHaveAttribute("href", "/support");
  });

  it("서랍에 전체 상품 링크를 보여준다", async () => {
    const user = userEvent.setup();
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));

    expect(
      within(screen.getByRole("dialog")).getByRole("link", {
        name: /전체 상품/,
      }),
    ).toHaveAttribute("href", "/products");
  });

  it("닫기 버튼 클릭 시 Sheet가 닫힌다", async () => {
    const user = userEvent.setup();
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    await user.click(screen.getByRole("button", { name: "메뉴 닫기" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("메뉴에 상품 유무와 관계없이 카테고리와 서브카테고리를 모두 보여준다", async () => {
    const user = userEvent.setup();
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const dialog = screen.getByRole("dialog");
    for (const name of [
      /초대장/,
      /답례품/,
      /웨딩소품/,
      /방명록 굿즈/,
      /예식 용품/,
    ])
      expect(within(dialog).getByRole("button", { name })).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: /방명록 굿즈/ }),
    );
    expect(
      within(dialog).getByRole("link", { name: "종이 방명록" }),
    ).toHaveAttribute("href", "/products/guestbook/sub/paper-guestbook");
    expect(
      within(dialog).getByRole("link", { name: "스탬프" }),
    ).toHaveAttribute("href", "/products/guestbook/sub/stamp");
  });

  it("nav 링크를 클릭하면 Sheet가 닫힌다", async () => {
    const user = userEvent.setup();
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("link", { name: /고객 센터/ }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("1024px 미만에서는 상단의 검색과 로그인 상태를 display로 숨긴다", () => {
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    const search = screen.getByRole("link", { name: "상품 검색" });
    const login = screen.getByRole("link", { name: "로그인" });
    expect(search.closest(".hidden")).toHaveClass("lg:flex");
    expect(login.closest(".hidden")).toHaveClass("lg:flex");
  });

  it.each([
    { name: /상품 검색/, href: "/products/search" },
    { name: "로그인", href: "/login" },
  ])("서랍의 $href 링크를 누르면 Sheet가 닫힌다", async ({ name, href }) => {
    const user = userEvent.setup();
    render(Header({ navigationType: "MAIN", isLoginRequired: false }));

    await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const link = within(screen.getByRole("dialog")).getByRole("link", { name });
    expect(link).toHaveAttribute("href", href);
    await user.click(link);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    { isLoginRequired: false, role: "link", name: "로그인" },
    { isLoginRequired: true, role: "button", name: "로그아웃" },
  ])(
    "조회에 실패하면 isLoginRequired가 $isLoginRequired인 화면의 상단과 서랍에 $name을 보여준다",
    async ({ isLoginRequired, role, name }) => {
      useAuthMock.mockReturnValue({
        session: null,
        isLoading: false,
        isError: true,
      });
      const user = userEvent.setup();
      render(Header({ navigationType: "MAIN", isLoginRequired }));

      expect(screen.getByRole(role, { name })).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "메뉴 열기" }));
      expect(
        within(screen.getByRole("dialog")).getByRole(role, { name }),
      ).toBeInTheDocument();
    },
  );

  it("관리자 메뉴에서는 로고와 관리자 메뉴만 두고 검색과 서랍을 뺀다", () => {
    render(Header({ navigationType: "ADMIN", isLoginRequired: true }));

    expect(screen.getByRole("link", { name: "Tie Knot" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "관리자 메뉴" })).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "상품 검색" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "메뉴 열기" }),
    ).not.toBeInTheDocument();
  });

  it("관리자 메뉴에서는 화면 너비와 관계없이 사용자 메뉴를 보여준다", () => {
    useAuthMock.mockReturnValue({
      session: { role: "ADMIN" },
      isLoading: false,
      isError: false,
    });
    render(Header({ navigationType: "ADMIN", isLoginRequired: true }));

    expect(
      screen.getByRole("button", { name: "사용자 메뉴" }).closest(".hidden"),
    ).toBeNull();
  });
});
