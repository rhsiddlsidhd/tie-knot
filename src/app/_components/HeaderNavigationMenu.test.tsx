import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { pathnameMock } = vi.hoisted(() => ({
  pathnameMock: vi.fn(() => "/"),
}));
vi.mock("next/navigation", () => ({ usePathname: pathnameMock }));

import { HeaderNavigationMenu } from "./HeaderNavigationMenu";

const links = [{ id: "support", label: "고객 센터", href: "/support" }];
const groupItem = {
  id: "guestbook",
  label: "방명록 굿즈",
  submenu: [
    {
      id: "paper-guestbook",
      label: "종이 방명록",
      href: "/products/guestbook?subCategory=paper-guestbook",
    },
  ],
};

describe("HeaderNavigationMenu", () => {
  it("서브카테고리 없는 항목은 바로 링크로 보여준다", () => {
    pathnameMock.mockReturnValue("/");
    render(<HeaderNavigationMenu groups={[groupItem]} links={links} />);

    expect(screen.getByRole("link", { name: "고객 센터" })).toHaveAttribute(
      "href",
      "/support",
    );
  });

  it("서브카테고리 있는 항목은 트리거로 보여주고, 클릭하면 서브카테고리 링크가 나타난다", async () => {
    pathnameMock.mockReturnValue("/");
    const user = userEvent.setup();
    render(<HeaderNavigationMenu groups={[groupItem]} links={links} />);

    expect(
      screen.queryByRole("link", { name: groupItem.label }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: groupItem.label }));

    for (const sub of groupItem.submenu) {
      expect(screen.getByRole("link", { name: sub.label })).toHaveAttribute(
        "href",
        sub.href,
      );
    }
  });

  it("현재 경로와 일치하는 링크에 active 상태를 표시한다", () => {
    pathnameMock.mockReturnValue("/support");
    render(<HeaderNavigationMenu groups={[groupItem]} links={links} />);

    expect(screen.getByRole("link", { name: "고객 센터" })).toHaveAttribute(
      "data-active",
    );
  });
});
