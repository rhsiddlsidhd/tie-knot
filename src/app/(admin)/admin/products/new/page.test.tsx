import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { PremiumFeature } from "@/domain/premium-feature";

const {
  verifySessionMock,
  listPremiumFeaturesMock,
  listSelectablePremiumFeaturesMock,
} = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
  listPremiumFeaturesMock: vi.fn(),
  listSelectablePremiumFeaturesMock: vi.fn(),
}));

vi.mock("@/server/data/auth", () => ({
  verifySession: verifySessionMock,
}));
vi.mock("@/server/data/premium-feature", () => ({
  listPremiumFeatures: listPremiumFeaturesMock,
  listSelectablePremiumFeatures: listSelectablePremiumFeaturesMock,
}));

vi.mock("./_components/ProductRegistrationForm", () => ({
  ProductRegistrationForm: ({
    premiumFeatures,
  }: {
    premiumFeatures: PremiumFeature[];
  }) => <div>폼:premiumFeatures={premiumFeatures.length}</div>,
}));

import NewProductPage from "./page";

const feature: PremiumFeature = {
  id: "feature-1",
  code: "GUESTBOOK",
  label: "방명록",
  description: "방명록 기능",
  additionalPrice: 3000,
  isActive: true,
  createdAt: new Date("2026-08-01T00:00:00.000Z").toISOString(),
};

describe("상품 등록 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
    listPremiumFeaturesMock.mockResolvedValue([]);
    listSelectablePremiumFeaturesMock.mockResolvedValue([]);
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

  it("인증에 실패하면(verifySession이 throw) 프리미엄 기능 목록 service를 호출하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(NewProductPage()).rejects.toThrow();

    expect(listSelectablePremiumFeaturesMock).not.toHaveBeenCalled();
  });

  it("service가 반환한 프리미엄 기능 목록을 등록 폼에 전달한다", async () => {
    listSelectablePremiumFeaturesMock.mockResolvedValue([feature]);

    render(await NewProductPage());

    expect(screen.getByText("폼:premiumFeatures=1")).toBeInTheDocument();
  });

  // 등록 중단(isActive: false)된 기능이 신규 상품 선택지에 남지 않게 하는 지점이다.
  // 전체 목록(listPremiumFeatures)은 고객 필터와 상품 수정 다이얼로그가
  // 계속 써야 하므로 이 경로에서만 좁힌다.
  it("전체 목록이 아니라 등록 가능한 기능만 조회한다", async () => {
    await NewProductPage();

    expect(listSelectablePremiumFeaturesMock).toHaveBeenCalledTimes(1);
    expect(listPremiumFeaturesMock).not.toHaveBeenCalled();
  });
});
