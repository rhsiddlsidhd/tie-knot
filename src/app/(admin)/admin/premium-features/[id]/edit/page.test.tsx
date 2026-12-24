import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { PremiumFeature } from "@/domain/premium-feature";

const { verifySessionMock, listPremiumFeaturesByIdsMock, notFoundMock } =
  vi.hoisted(() => ({
    verifySessionMock: vi.fn(),
    listPremiumFeaturesByIdsMock: vi.fn(),
    notFoundMock: vi.fn(() => {
      throw new Error("NEXT_NOT_FOUND");
    }),
  }));

vi.mock("next/navigation", () => ({ notFound: notFoundMock }));
vi.mock("@/server/data/auth", () => ({ verifySession: verifySessionMock }));
vi.mock("@/server/data/premium-feature", () => ({
  listPremiumFeaturesByIds: listPremiumFeaturesByIdsMock,
}));
vi.mock("./_components/PremiumFeatureEditForm", () => ({
  PremiumFeatureEditForm: ({
    premiumFeature,
  }: {
    premiumFeature: PremiumFeature;
  }) => (
    <div>
      수정 폼:{premiumFeature.id}:{premiumFeature.label}
    </div>
  ),
}));

import PremiumFeatureEditPage from "./page";

const callPage = (id = "feature-1") =>
  PremiumFeatureEditPage({ params: Promise.resolve({ id }) });

describe("프리미엄 기능 수정 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({ role: "ADMIN" });
    listPremiumFeaturesByIdsMock.mockResolvedValue([
      { id: "feature-1", label: "갤러리 확대 보기" },
    ]);
  });

  it("ADMIN 권한을 확인하고 조회한 기능 값으로 수정 폼을 보여준다", async () => {
    render(await callPage());

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
    expect(listPremiumFeaturesByIdsMock).toHaveBeenCalledWith(["feature-1"]);
    expect(
      screen.getByRole("heading", { name: "프리미엄 기능 수정" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("수정 폼:feature-1:갤러리 확대 보기"),
    ).toBeInTheDocument();
  });

  it("머리말에서 기능 목록과 이 기능의 연결 상품 화면으로 이동할 수 있다", async () => {
    render(await callPage());

    expect(screen.getByRole("link", { name: "기능 목록" })).toHaveAttribute(
      "href",
      "/admin/premium-features",
    );
    expect(screen.getByRole("link", { name: "연결 상품" })).toHaveAttribute(
      "href",
      "/admin/premium-features/feature-1/products",
    );
  });

  it("기능이 없으면 notFound로 처리한다", async () => {
    listPremiumFeaturesByIdsMock.mockResolvedValue([]);

    await expect(callPage("missing")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("인증에 실패하면(verifySession이 throw) 기능을 조회하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(callPage()).rejects.toThrow("redirect");
    expect(listPremiumFeaturesByIdsMock).not.toHaveBeenCalled();
  });
});
