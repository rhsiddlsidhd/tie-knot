import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const { verifySessionMock, findOwnedMobileInvitationByOrderMock } = vi.hoisted(
  () => ({
    verifySessionMock: vi.fn(),
    findOwnedMobileInvitationByOrderMock: vi.fn(),
  }),
);

vi.mock("@/server/data/auth", () => ({
  verifySession: verifySessionMock,
}));
vi.mock("@/server/data/mobile-invitation", () => ({
  findOwnedMobileInvitationByOrder: findOwnedMobileInvitationByOrderMock,
}));

vi.mock("./_components/MobileInvitationStatusControls", () => ({
  MobileInvitationStatusControls: ({
    orderId,
    status,
  }: {
    orderId: string;
    status?: string;
  }) => (
    <div>
      StatusControls:orderId={orderId}:status={status ?? "none"}
    </div>
  ),
}));
vi.mock("./_components/MobileInvitationForm", () => ({
  MobileInvitationForm: ({ invitation }: { invitation: unknown }) => (
    <div>MobileInvitationForm:{JSON.stringify(invitation)}</div>
  ),
}));

import Page from "./page";

const session = { role: "USER" as const, email: "a@x.com", userId: "user-1" };

describe("모바일 청첩장 편집 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue(session);
    findOwnedMobileInvitationByOrderMock.mockResolvedValue(null);
  });

  it("세션을 확인한 뒤 그 userId로 주문 소유 청첩장을 조회한다", async () => {
    await Page({ params: Promise.resolve({ orderId: "order-1" }) });

    expect(verifySessionMock).toHaveBeenCalled();
    expect(findOwnedMobileInvitationByOrderMock).toHaveBeenCalledWith(
      "order-1",
      "user-1",
    );
  });

  it("세션 검증에 실패하면(throw) 청첩장 조회를 호출하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(
      Page({ params: Promise.resolve({ orderId: "order-1" }) }),
    ).rejects.toThrow();

    expect(findOwnedMobileInvitationByOrderMock).not.toHaveBeenCalled();
  });

  it("저장된 청첩장이 없으면 status 없이 StatusControls를 렌더한다", async () => {
    findOwnedMobileInvitationByOrderMock.mockResolvedValue(null);

    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(
      screen.getByText("StatusControls:orderId=order-1:status=none"),
    ).toBeInTheDocument();
  });

  it("저장된 청첩장의 status를 StatusControls에 전달한다", async () => {
    findOwnedMobileInvitationByOrderMock.mockResolvedValue({ status: "draft" });

    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(
      screen.getByText("StatusControls:orderId=order-1:status=draft"),
    ).toBeInTheDocument();
  });

  it("조회한 청첩장을 폼에 넘긴다", async () => {
    findOwnedMobileInvitationByOrderMock.mockResolvedValue({ status: "draft" });

    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(
      screen.getByText('MobileInvitationForm:{"status":"draft"}'),
    ).toBeInTheDocument();
  });

  it("저장된 청첩장이 없으면 폼에 null을 넘긴다", async () => {
    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(screen.getByText("MobileInvitationForm:null")).toBeInTheDocument();
  });

  it("레이아웃이 이미 그리는 본문 영역을 다시 만들지 않는다", async () => {
    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });

  it("주문 목록으로 돌아가는 링크를 보여준다", async () => {
    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(screen.getByRole("link", { name: "주문 목록으로" })).toHaveAttribute(
      "href",
      "/my-orders",
    );
  });
});
