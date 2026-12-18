import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("?t=token-1"),
}));

vi.mock("@/server/actions/update-user-password-action", () => ({
  updateUserPasswordAction: vi.fn(),
}));
vi.mock("@/server/actions/clear-user-email-cookie-action", () => ({
  clearUserEmailCookieAction: vi.fn().mockResolvedValue(undefined),
}));

import { clearUserEmailCookieAction } from "@/server/actions/clear-user-email-cookie-action";
import { UpdatePasswordFormSection } from "./UpdatePasswordFormSection";

describe("UpdatePasswordFormSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("언마운트 시 userEmail 쿠키 정리 액션을 호출한다", () => {
    const { unmount } = render(<UpdatePasswordFormSection />);

    unmount();

    expect(clearUserEmailCookieAction).toHaveBeenCalled();
  });
});
