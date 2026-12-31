import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getPublishedMobileInvitationMock } = vi.hoisted(() => ({
  getPublishedMobileInvitationMock: vi.fn(),
}));

vi.mock("@/server/data/mobile-invitation", () => ({
  findPublishedMobileInvitationByPublicKey: getPublishedMobileInvitationMock,
}));

vi.mock("../../../_components/MobileInvitation", () => ({
  MobileInvitation: ({
    publicKey,
    theme,
    canEditGuestbook,
  }: {
    publicKey: string;
    theme: string;
    canEditGuestbook: boolean;
  }) => (
    <div>
      <p>
        청첩장:{publicKey}:{theme}
      </p>
      {canEditGuestbook && <p>방명록 쓰기 가능</p>}
    </div>
  ),
}));

import Page, { generateStaticParams } from "./page";

describe("공개 청첩장 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("빌드할 때는 청첩장을 미리 만들지 않고 첫 방문 때 만든다", () => {
    expect(generateStaticParams()).toEqual([]);
  });

  it("존재하지 않는 공개 키면 준비 중 안내를 렌더링한다", async () => {
    getPublishedMobileInvitationMock.mockResolvedValue(null);

    render(await Page({ params: Promise.resolve({ publicKey: "missing" }) }));

    expect(screen.getByText("준비 중인 청첩장입니다")).toBeInTheDocument();
  });

  it("draft 청첩장은 본문을 공개하지 않는다", async () => {
    getPublishedMobileInvitationMock.mockResolvedValue({ status: "draft" });

    render(await Page({ params: Promise.resolve({ publicKey: "draft-key" }) }));

    expect(screen.getByText("준비 중인 청첩장입니다")).toBeInTheDocument();
    expect(screen.queryByText("청첩장:draft-key")).not.toBeInTheDocument();
  });

  it("만료된 청첩장은 종료 안내를 렌더링한다", async () => {
    getPublishedMobileInvitationMock.mockResolvedValue({
      status: "published",
      productId: "product-1",
      content: { weddingDate: new Date("2020-01-01"), theme: "default" },
    });

    render(
      await Page({ params: Promise.resolve({ publicKey: "expired-key" }) }),
    );

    expect(screen.getByText("종료된 청첩장입니다")).toBeInTheDocument();
  });

  it("게시된 청첩장은 저장된 theme 스냅샷으로 본문을 렌더링한다 (상품을 다시 조회하지 않는다)", async () => {
    getPublishedMobileInvitationMock.mockResolvedValue({
      status: "published",
      productId: "product-1",
      content: { weddingDate: new Date("2099-01-01"), theme: "blossom" },
    });

    render(
      await Page({ params: Promise.resolve({ publicKey: "published-key" }) }),
    );

    expect(
      screen.getByText("청첩장:published-key:blossom"),
    ).toBeInTheDocument();
  });

  it("게시된 청첩장은 방명록을 쓸 수 있고 편집으로 돌아가는 링크가 없다", async () => {
    getPublishedMobileInvitationMock.mockResolvedValue({
      status: "published",
      productId: "product-1",
      content: { weddingDate: new Date("2099-01-01"), theme: "blossom" },
    });

    render(
      await Page({ params: Promise.resolve({ publicKey: "published-key" }) }),
    );

    expect(screen.getByText("방명록 쓰기 가능")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
