import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { usePathnameMock } = vi.hoisted(() => ({ usePathnameMock: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: usePathnameMock }));

import AdminError from "./error";

const renderError = (pathname: string) => {
  usePathnameMock.mockReturnValue(pathname);
  render(<AdminError error={new Error("실패")} unstable_retry={vi.fn()} />);
};

describe("관리자 오류 화면", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("대시보드가 아닌 화면에서 실패하면 대시보드로 돌아가는 링크를 보여준다", () => {
    renderError("/admin/orders");

    expect(
      screen.getByRole("link", { name: "관리자 대시보드로" }),
    ).toHaveAttribute("href", "/admin");
  });

  it("대시보드에서 실패하면 주문 관리로 이동하는 링크를 보여준다", () => {
    renderError("/admin");

    expect(screen.getByRole("link", { name: "주문 관리로" })).toHaveAttribute(
      "href",
      "/admin/orders",
    );
  });
});
