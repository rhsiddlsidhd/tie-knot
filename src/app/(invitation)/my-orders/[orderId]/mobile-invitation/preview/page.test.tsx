import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const {
  verifySessionMock,
  findOwnedMobileInvitationPreviewByOrderMock,
  findProductMock,
  notFoundMock,
} = vi.hoisted(() => ({
  verifySessionMock: vi.fn(),
  findOwnedMobileInvitationPreviewByOrderMock: vi.fn(),
  findProductMock: vi.fn(),
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("@/server/data/auth", () => ({
  verifySession: verifySessionMock,
}));
vi.mock("@/server/data/mobile-invitation", () => ({
  findOwnedMobileInvitationPreviewByOrder:
    findOwnedMobileInvitationPreviewByOrderMock,
}));
vi.mock("@/server/data/product", () => ({
  findProduct: findProductMock,
}));
vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}));

vi.mock("../../../../../_components/MobileInvitation", () => ({
  MobileInvitation: ({
    publicKey,
    theme,
    features,
    canEditGuestbook,
  }: {
    publicKey: string;
    theme: string;
    features: string[];
    canEditGuestbook: boolean;
  }) => (
    <div>
      <p>
        초대장:publicKey={publicKey}:theme={theme}:features={features.length}
      </p>
      <p>
        {canEditGuestbook === false ? "방명록 보기 전용" : "방명록 쓰기 가능"}
      </p>
    </div>
  ),
}));

import Page from "./page";

const session = { role: "USER" as const, email: "a@x.com", userId: "user-1" };

describe("모바일 청첩장 미리보기 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    verifySessionMock.mockResolvedValue(session);
  });

  it("세션을 확인한 뒤 그 userId로 주문 소유 미리보기를 조회한다", async () => {
    findOwnedMobileInvitationPreviewByOrderMock.mockResolvedValue({
      productId: "prod-1",
      publicKey: "pub-1",
      content: {},
      features: [],
    });
    findProductMock.mockResolvedValue(null);

    await Page({ params: Promise.resolve({ orderId: "order-1" }) });

    expect(verifySessionMock).toHaveBeenCalled();
    expect(findOwnedMobileInvitationPreviewByOrderMock).toHaveBeenCalledWith(
      "order-1",
      "user-1",
    );
  });

  it("세션 검증에 실패하면(throw) 미리보기 조회를 호출하지 않는다", async () => {
    verifySessionMock.mockRejectedValue(new Error("redirect"));

    await expect(
      Page({ params: Promise.resolve({ orderId: "order-1" }) }),
    ).rejects.toThrow();

    expect(findOwnedMobileInvitationPreviewByOrderMock).not.toHaveBeenCalled();
  });

  it("미리보기가 없으면 notFound를 호출하고 상품 조회는 하지 않는다", async () => {
    findOwnedMobileInvitationPreviewByOrderMock.mockResolvedValue(null);

    await expect(
      Page({ params: Promise.resolve({ orderId: "order-1" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(findProductMock).not.toHaveBeenCalled();
  });

  it("미리보기가 있으면 상품을 조회해 테마를 초대장에 전달한다", async () => {
    findOwnedMobileInvitationPreviewByOrderMock.mockResolvedValue({
      productId: "prod-1",
      publicKey: "pub-1",
      content: {},
      features: ["GUESTBOOK"],
    });
    findProductMock.mockResolvedValue({ theme: "floral" });

    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(findProductMock).toHaveBeenCalledWith("prod-1");
    expect(
      screen.getByText("초대장:publicKey=pub-1:theme=floral:features=1"),
    ).toBeInTheDocument();
  });

  it("상품이 없으면 기본 테마 default를 사용한다", async () => {
    findOwnedMobileInvitationPreviewByOrderMock.mockResolvedValue({
      productId: "prod-1",
      publicKey: "pub-1",
      content: {},
      features: [],
    });
    findProductMock.mockResolvedValue(null);

    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(
      screen.getByText("초대장:publicKey=pub-1:theme=default:features=0"),
    ).toBeInTheDocument();
  });

  it("방명록은 보기 전용으로 두고 그 주문의 편집 화면으로 돌아가는 링크를 보여준다", async () => {
    findOwnedMobileInvitationPreviewByOrderMock.mockResolvedValue({
      productId: "prod-1",
      publicKey: "pub-1",
      content: {},
      features: [],
    });
    findProductMock.mockResolvedValue(null);

    render(await Page({ params: Promise.resolve({ orderId: "order-1" }) }));

    expect(screen.getByText("방명록 보기 전용")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "편집으로 돌아가기" }),
    ).toHaveAttribute("href", "/my-orders/order-1/mobile-invitation");
  });
});
