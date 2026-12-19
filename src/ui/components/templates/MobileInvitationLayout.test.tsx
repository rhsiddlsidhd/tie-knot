import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MobileInvitationLayout } from "./MobileInvitationLayout";

vi.mock("@/ui/components/molecules/ThemeAmbience", () => ({
  ThemeAmbience: (): null => null,
}));
vi.mock("@/ui/components/molecules/InteractionOverlay", () => ({
  InteractionOverlay: (): null => null,
}));

it("테마 안에서 표지부터 방명록과 계좌, 하단까지 같은 순서로 배치한다", () => {
  const { container } = render(
    <MobileInvitationLayout
      theme="botanical"
      hero="표지"
      message="인사"
      calendar="달력"
      gallery="사진"
      location="위치"
      divider="구분"
      guestbook="방명록"
      accounts="계좌"
      footer="하단"
    />,
  );
  expect(container.firstElementChild).toHaveAttribute(
    "data-theme",
    "botanical",
  );
  expect(container.firstElementChild).toHaveTextContent(
    /^표지인사달력사진위치구분방명록계좌하단$/,
  );
});
