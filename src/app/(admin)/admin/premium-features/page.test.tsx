import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const { verifySessionMock } = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
}));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("./_components/PremiumFeaturesTable", () => ({
  PremiumFeaturesTable: () => <div>프리미엄 기능 테이블</div>,
}));

import PremiumFeaturesPage from "./page";

describe("관리자 프리미엄 기능 목록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
  });

  it("ADMIN 권한을 확인한 뒤 프리미엄 기능 테이블을 렌더링한다", async () => {
    render(await PremiumFeaturesPage());

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(screen.getByText("프리미엄 기능 테이블")).toBeInTheDocument();
  });

  it("인증에 실패하면(verifySession이 throw) 테이블을 렌더링하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(PremiumFeaturesPage()).rejects.toThrow("redirect");
  });

  it("제목·설명·기능 등록 링크를 보여준다", async () => {
    render(await PremiumFeaturesPage());

    expect(
      screen.getByRole("heading", { name: "프리미엄 기능 목록" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("상품에 추가할 수 있는 유료 기능을 관리합니다."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "기능 등록" })).toHaveAttribute(
      "href",
      "/admin/premium-features/new",
    );
  });
});
