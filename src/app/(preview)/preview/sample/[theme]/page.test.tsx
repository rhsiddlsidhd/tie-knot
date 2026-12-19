import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { MobileInvitationContent } from "@/domain/mobile-invitation";
import { MOBILE_INVITATION_THEMES } from "@/domain/theme";

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}));

vi.mock("../../../../_components/MobileInvitation", () => ({
  MobileInvitation: ({
    content,
    publicKey,
    features,
    theme,
  }: {
    content: MobileInvitationContent;
    publicKey: string;
    features: string[];
    theme: string;
  }) => (
    <div>
      초대장:theme={theme}:publicKey={publicKey}:features=
      {features.join(",")}:venue={content.venue}
    </div>
  ),
}));

import Page from "./page";

const buildParams = (theme: string) => Promise.resolve({ theme });

describe("sample/[theme] 프리뷰 페이지", () => {
  beforeEach(() => {
    notFoundMock.mockClear();
  });

  it("등록되지 않은 테마 세그먼트면 notFound를 호출한다", async () => {
    await expect(Page({ params: buildParams("not-a-theme") })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("등록된 테마 세그먼트면 sample 고정 콘텐츠와 그 테마로 초대장을 렌더한다", async () => {
    render(await Page({ params: buildParams("botanical") }));

    expect(
      screen.getByText(
        "초대장:theme=botanical:publicKey=sample:features=GALLERY_LIGHTBOX:venue=타이노트 웨딩홀",
      ),
    ).toBeInTheDocument();
  });

  it.each(MOBILE_INVITATION_THEMES)(
    "등록된 테마 '%s' 각각에 대해 notFound 없이 렌더한다",
    async (theme) => {
      render(await Page({ params: buildParams(theme) }));

      expect(
        screen.getByText(new RegExp(`초대장:theme=${theme}:`)),
      ).toBeInTheDocument();
      expect(notFoundMock).not.toHaveBeenCalled();
    },
  );
});
