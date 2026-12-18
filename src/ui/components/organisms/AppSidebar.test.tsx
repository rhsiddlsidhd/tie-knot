import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SidebarTrigger, SidebarProvider } from "@/ui/components/ui/sidebar";
import { AppSidebar } from "@/ui/components/organisms/AppSidebar";

const renderSidebar = (navigationType: "ADMIN" | "MY_PROFILE" | "MY_ORDER") => {
  return render(
    <SidebarProvider isMobile={false} defaultOpen>
      <AppSidebar navigationType={navigationType} pathname="/admin" />
    </SidebarProvider>,
  );
};

describe("AppSidebar", () => {
  it("모바일 홈 기준 로고와 서비스 문구를 표시한다", () => {
    renderSidebar("ADMIN");

    expect(screen.getByRole("link", { name: "Tie Knot" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByText("매듭을 맺다 & 웨딩 이커머스")).toBeInTheDocument();
  });

  it.each([
    ["ADMIN", "대시보드"],
    ["MY_PROFILE", "프로필"],
    ["MY_ORDER", "주문 정보"],
  ] as const)(
    "%s 타입에 해당하는 메뉴를 표시한다",
    (navigationType, menuName) => {
      renderSidebar(navigationType);

      expect(screen.getByText(menuName)).toBeInTheDocument();
    },
  );

  it("주문과 프로필 사이드바는 해당 라우트 메뉴만 표시한다", () => {
    const { unmount } = renderSidebar("MY_ORDER");

    expect(screen.getByText("주문 정보")).toBeInTheDocument();
    expect(screen.queryByText("고객 센터")).not.toBeInTheDocument();
    expect(screen.queryByText("프로필")).not.toBeInTheDocument();

    unmount();
    renderSidebar("MY_PROFILE");

    expect(screen.getByText("프로필")).toBeInTheDocument();
    expect(screen.queryByText("주문 정보")).not.toBeInTheDocument();
  });

  it("링크를 클릭하면 사이드바를 즉시 닫는다", async () => {
    const user = userEvent.setup();
    const { container } = renderSidebar("MY_PROFILE");
    const sidebar = container.querySelector(
      '[data-slot="sidebar"][data-state]',
    );

    expect(sidebar).toHaveAttribute("data-state", "expanded");

    await user.click(screen.getByRole("link", { name: /프로필/ }));

    expect(sidebar).toHaveAttribute("data-state", "collapsed");
  });
});

it("모바일에서는 토글을 눌러야 메뉴 대화상자가 열린다", async () => {
  const user = userEvent.setup();
  render(
    <SidebarProvider isMobile>
      <SidebarTrigger />
      <AppSidebar navigationType="ADMIN" pathname="/admin" />
    </SidebarProvider>,
  );
  expect(
    screen.queryByRole("link", { name: "대시보드" }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Toggle Sidebar" }));
  expect(
    await screen.findByRole("dialog", { name: "Sidebar" }),
  ).toBeInTheDocument();
});
