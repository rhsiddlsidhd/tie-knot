import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";

const { verifySessionMock } = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
}));

vi.mock("@/server/data/auth", () => ({
  verifySession: verifySessionMock,
}));

vi.mock("./_components/PremiumFeatureRegistrationForm", () => ({
  PremiumFeatureRegistrationForm: () => <div>새-프리미엄-기능-폼</div>,
}));

import NewPremiumFeaturePage from "./page";

describe("프리미엄 기능 등록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
  });

  it("ADMIN 권한으로 verifySession을 호출한다", async () => {
    await NewPremiumFeaturePage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
  });

  it("인증에 성공하면 등록 폼을 렌더링한다", async () => {
    render(await NewPremiumFeaturePage());

    expect(screen.getByText("새-프리미엄-기능-폼")).toBeInTheDocument();
  });

  it("공용 머리말에 제목·설명과 기능 목록 링크를 보여준다", async () => {
    const { container } = render(await NewPremiumFeaturePage());

    const header = container.querySelector<HTMLElement>(
      "[data-slot='admin-page-header']",
    );
    if (!header) throw new Error("머리말을 찾지 못했습니다");
    expect(
      within(header).getByRole("heading", {
        level: 1,
        name: "프리미엄 기능 등록",
      }),
    ).toBeVisible();
    expect(
      within(header).getByText(
        "상품에 추가할 수 있는 새로운 유료 기능을 등록합니다.",
      ),
    ).toBeVisible();
    expect(
      within(header).getByRole("link", { name: "기능 목록" }),
    ).toHaveAttribute("href", "/admin/premium-features");
  });

  it("인증에 실패하면(verifySession이 throw) 렌더링하지 않고 그대로 전파한다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(NewPremiumFeaturePage()).rejects.toThrow("redirect");
  });
});
