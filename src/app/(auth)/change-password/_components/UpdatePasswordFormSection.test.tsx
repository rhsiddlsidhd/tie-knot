import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { use } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { useSearchParamsMock } = vi.hoisted(() => ({
  useSearchParamsMock: vi.fn<() => URLSearchParams>(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: useSearchParamsMock,
}));

vi.mock("@/server/actions/update-user-password-action", () => ({
  updateUserPasswordAction: vi.fn(),
}));
vi.mock("@/server/actions/clear-user-email-cookie-action", () => ({
  clearUserEmailCookieAction: vi.fn().mockResolvedValue(undefined),
}));

import { clearUserEmailCookieAction } from "@/server/actions/clear-user-email-cookie-action";
import { updateUserPasswordAction } from "@/server/actions/update-user-password-action";
import { UpdatePasswordFormSection } from "./UpdatePasswordFormSection";

// 서버 렌더링처럼 주소를 아직 모를 때의 useSearchParams를 재현한다.
const unresolvedSearchParams = new Promise<URLSearchParams>(() => {});

const openUrl = (url: string) => window.history.replaceState(null, "", url);

// 토큰은 제출할 때 읽으므로 화면을 렌더링한 뒤에 주소를 연다.
const submitPasswordAt = async (url: string) => {
  const user = userEvent.setup();
  render(<UpdatePasswordFormSection />);
  openUrl(url);

  await user.type(screen.getByLabelText("비밀번호"), "password1234!A");
  await user.type(screen.getByLabelText("비밀번호 확인"), "password1234!A");
  await user.click(screen.getByRole("button", { name: /비밀번호 변경/ }));
  await waitFor(() => {
    expect(updateUserPasswordAction).toHaveBeenCalledOnce();
  });
};

const getSubmittedToken = () =>
  vi.mocked(updateUserPasswordAction).mock.calls[0]?.[1].get("token");

describe("UpdatePasswordFormSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 토큰을 훅이 아니라 실제 주소에서 읽는지 구별하도록 주소와 다른 값을 준다.
    useSearchParamsMock.mockImplementation(
      () => new URLSearchParams("?t=hook-token"),
    );
  });

  afterEach(() => {
    openUrl("/");
  });

  it("주소를 아직 읽지 못해도 비밀번호 입력 두 개를 보여준다", async () => {
    useSearchParamsMock.mockImplementation(() => use(unresolvedSearchParams));

    await act(async () => {
      render(<UpdatePasswordFormSection />);
    });

    expect(screen.getByLabelText("비밀번호")).toBeInTheDocument();
    expect(screen.getByLabelText("비밀번호 확인")).toBeInTheDocument();
  });

  it("주소의 t를 token으로 제출한다", async () => {
    await submitPasswordAt("/change-password?t=token-1");

    expect(getSubmittedToken()).toBe("token-1");
  });

  it("주소에 t가 없으면 빈 token을 제출한다", async () => {
    await submitPasswordAt("/change-password");

    expect(getSubmittedToken()).toBe("");
  });

  it("언마운트 시 userEmail 쿠키 정리 액션을 호출한다", () => {
    const { unmount } = render(<UpdatePasswordFormSection />);

    unmount();

    expect(clearUserEmailCookieAction).toHaveBeenCalled();
  });
});
