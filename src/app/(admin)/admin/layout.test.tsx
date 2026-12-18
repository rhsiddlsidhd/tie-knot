import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
}));
vi.mock("@/app/(admin)/admin/_components/AdminModal", () => ({
  AdminModal: (): null => null,
}));

import AdminLayout from "./layout";

describe("(admin) AdminLayout", () => {
  it("관리자 레이아웃은 토스트 알림 영역을 추가하지 않는다", () => {
    render(<AdminLayout>관리자 페이지</AdminLayout>);

    expect(
      screen.queryByRole("region", { name: /^Notifications/ }),
    ).not.toBeInTheDocument();
  });

  it("공통 사이드바에 관리자 메뉴와 페이지 내용을 표시한다", () => {
    render(<AdminLayout>관리자 페이지</AdminLayout>);

    expect(screen.getByRole("link", { name: "Tie Knot" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getAllByRole("link", { name: /대시보드/ })).toHaveLength(2);
    expect(
      within(screen.getByRole("main")).getByRole("link", { name: "대시보드" }),
    ).toHaveAttribute("href", "/admin");
    expect(screen.getByText("관리자 페이지")).toBeInTheDocument();
  });
});
