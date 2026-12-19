import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { DashboardStats } from "@/domain/dashboard";

const { verifySessionMock, getDashboardStatsServiceMock } = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
  getDashboardStatsServiceMock: vi.fn(),
}));

vi.mock("@/server/data/auth", () => ({
  verifySession: verifySessionMock,
}));
vi.mock("@/server/data/dashboard", () => ({
  getDashboardStatsService: getDashboardStatsServiceMock,
}));

import AdminDashboard from "./page";

const buildStats = (overrides?: Partial<DashboardStats>): DashboardStats => ({
  totalProducts: 24,
  productsCreatedThisMonth: 2,
  totalUsers: 342,
  usersCreatedThisMonth: 23,
  revenueThisMonth: 1234000,
  revenuePreviousMonth: 1000000,
  paidOrderCountThisMonth: 89,
  paidOrderCountPreviousMonth: 80,
  recentOrders: [
    {
      merchantUid: "TK-20260821-0142",
      buyerName: "김민준",
      productTitle: "봄빛 청첩장 세트",
      finalPrice: 31000,
      orderStatus: "CONFIRMED",
      createdAt: new Date("2026-08-27T10:00:00.000Z"),
    },
  ],
  ...overrides,
});

const renderPage = async (overrides?: Partial<DashboardStats>) => {
  getDashboardStatsServiceMock.mockResolvedValue(buildStats(overrides));
  render(await AdminDashboard());
};

const getCard = (titleText: string) => {
  const title = screen.getByText(titleText);
  const card = title.closest('[data-slot="card"]');
  if (!card) throw new Error(`카드(${titleText})를 찾지 못했습니다`);
  return within(card as HTMLElement);
};

describe("관리자 홈 /admin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue({
      role: "ADMIN",
      email: "a@x.com",
      userId: "1",
    });
  });

  it("사이드바 메뉴 이름을 제목으로 표시하고 환영 문구를 보여준다", async () => {
    await renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: "대시보드" }),
    ).toBeVisible();
    expect(
      screen.getByText("모바일 청첩장 관리자 대시보드에 오신 것을 환영합니다."),
    ).toBeVisible();
  });

  it("ADMIN 권한으로 verifySession을 호출한다", async () => {
    await renderPage();

    expect(verifySessionMock).toHaveBeenCalledWith("ADMIN");
  });

  it("인증에 실패하면(verifySession이 throw) 통계 service를 호출하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(AdminDashboard()).rejects.toThrow();

    expect(getDashboardStatsServiceMock).not.toHaveBeenCalled();
  });

  it("통계 카드 4개의 값과 증감, 최근 주문을 보여준다", async () => {
    await renderPage();

    expect(getCard("등록 상품").getByText("24")).toBeInTheDocument();
    expect(getCard("등록 상품").getByText("+2개 이번 달")).toBeInTheDocument();

    expect(getCard("총 매출").getByText("₩1,234,000")).toBeInTheDocument();
    expect(
      getCard("총 매출").getByText("+23.4% 지난 달 대비"),
    ).toBeInTheDocument();

    expect(getCard("결제 주문").getByText("89")).toBeInTheDocument();
    expect(
      getCard("결제 주문").getByText("+11.3% 지난 달 대비"),
    ).toBeInTheDocument();

    expect(getCard("활동 회원").getByText("342")).toBeInTheDocument();
    expect(getCard("활동 회원").getByText("+23명 이번 달")).toBeInTheDocument();

    expect(
      getCard("등록 상품").getByText("삭제 제외 전체 상품"),
    ).toBeInTheDocument();
    expect(
      getCard("총 매출").getByText("이번 달 결제 완료 기준"),
    ).toBeInTheDocument();
    expect(
      getCard("결제 주문").getByText("이번 달 결제 완료 주문"),
    ).toBeInTheDocument();
    expect(
      getCard("활동 회원").getByText("탈퇴 제외 가입 회원"),
    ).toBeInTheDocument();

    expect(screen.getByText("TK-20260821-0142")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "전체 보기" })).toHaveAttribute(
      "href",
      "/admin/orders",
    );
  });

  it("전월 실적이 0이면 매출과 결제 주문의 증감을 표시하지 않는다", async () => {
    await renderPage({
      revenuePreviousMonth: 0,
      paidOrderCountPreviousMonth: 0,
    });

    expect(screen.queryByText(/지난 달 대비/)).not.toBeInTheDocument();
    // 상품과 회원의 증감은 이번 달 증가분 기준이라 영향받지 않는다.
    expect(getCard("등록 상품").getByText("+2개 이번 달")).toBeInTheDocument();
    expect(getCard("활동 회원").getByText("+23명 이번 달")).toBeInTheDocument();
  });

  it("주문이 없으면 빈 상태 문구를 보여주고 통계 카드는 그대로 보여준다", async () => {
    await renderPage({ recentOrders: [] });

    expect(screen.getByText("아직 주문이 없습니다")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(getCard("등록 상품").getByText("24")).toBeInTheDocument();
    expect(getCard("총 매출").getByText("₩1,234,000")).toBeInTheDocument();
  });

  it("모든 지표가 0이면 값 0은 보여주고 증감은 모두 생략한다", async () => {
    await renderPage({
      totalProducts: 0,
      productsCreatedThisMonth: 0,
      totalUsers: 0,
      usersCreatedThisMonth: 0,
      revenueThisMonth: 0,
      revenuePreviousMonth: 0,
      paidOrderCountThisMonth: 0,
      paidOrderCountPreviousMonth: 0,
      recentOrders: [],
    });

    expect(getCard("등록 상품").getByText("0")).toBeInTheDocument();
    expect(getCard("총 매출").getByText("₩0")).toBeInTheDocument();
    expect(getCard("결제 주문").getByText("0")).toBeInTheDocument();
    expect(getCard("활동 회원").getByText("0")).toBeInTheDocument();
    expect(screen.queryByText(/이번 달$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/지난 달 대비/)).not.toBeInTheDocument();
  });
});
