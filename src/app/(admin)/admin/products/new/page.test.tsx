import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";

const { verifySessionMock } = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
}));

vi.mock("@/server/data/auth", () => ({
  verifySession: verifySessionMock,
}));
vi.mock("./_components/ProductRegistrationForm", () => ({
  ProductRegistrationForm: () => <div>상품 등록 폼</div>,
}));

import NewProductPage from "./page";

describe("상품 등록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
  });

  it("ADMIN 권한으로 verifySession을 호출한다", async () => {
    await NewProductPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
  });

  it("공용 머리말에 제목·설명과 상품 목록 링크를 보여준다", async () => {
    const { container } = render(await NewProductPage());

    const header = container.querySelector<HTMLElement>(
      "[data-slot='admin-page-header']",
    );
    if (!header) throw new Error("머리말을 찾지 못했습니다");
    expect(
      within(header).getByRole("heading", { level: 1, name: "상품 등록" }),
    ).toBeVisible();
    expect(
      within(header).getByText("새로운 템플릿 상품을 등록합니다."),
    ).toBeVisible();
    expect(
      within(header).getByRole("link", { name: "상품 목록" }),
    ).toHaveAttribute("href", "/admin/products");
  });

  it("인증에 실패하면 화면을 그리지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(NewProductPage()).rejects.toThrow("redirect");
  });

  it("등록 폼을 보여준다", async () => {
    render(await NewProductPage());

    expect(screen.getByText("상품 등록 폼")).toBeInTheDocument();
  });
});
