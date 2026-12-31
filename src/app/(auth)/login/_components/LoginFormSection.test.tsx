import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { mutateMock, pushMock } = vi.hoisted(() => ({
  mutateMock: vi.fn(),
  pushMock: vi.fn(),
}));

vi.mock("swr", () => ({ mutate: mutateMock }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock("@/server/actions/login-user-action", () => ({
  loginUserAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

import { loginUserAction } from "@/server/actions/login-user-action";
import { LoginFormSection } from "./LoginFormSection";

const openUrl = (url: string) => window.history.replaceState(null, "", url);

const submitLogin = async (password: string) => {
  const user = userEvent.setup();
  render(<LoginFormSection />);

  await user.type(screen.getByLabelText("이메일"), "a@b.com");
  await user.type(screen.getByLabelText("비밀번호"), password);
  await user.click(screen.getByRole("button", { name: /로그인/ }));
};

// 성공 응답이 오는 시점의 주소를 읽는지 보도록, urlOnSuccess는 그때 연다.
const succeedLogin = (urlOnSuccess = "/login") =>
  vi.mocked(loginUserAction).mockImplementation(async () => {
    openUrl(urlOnSuccess);
    return {
      success: true,
      data: { role: "USER", email: "a@b.com", userId: "user-1" },
    };
  });

describe("LoginFormSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    openUrl("/login");
  });

  afterEach(() => {
    openUrl("/");
  });

  it("로그인 성공 시 세션 캐시를 낙관적으로 갱신한다", async () => {
    succeedLogin();

    await submitLogin("password1234");

    await waitFor(() => {
      expect(mutateMock).toHaveBeenCalledWith(
        "/api/auth/me",
        { role: "USER", email: "a@b.com", userId: "user-1" },
        false,
      );
    });
  });

  it.each([
    {
      label: "상품 ID가 있으면 그 상품의 결제 화면",
      url: "/login?productId=product-1",
      returnPath: "/payment?productId=product-1",
    },
    { label: "상품 ID가 없으면 홈", url: "/login", returnPath: "/" },
    {
      label: "상품 ID가 빈 값이면 빈 상품 ID의 결제 화면",
      url: "/login?productId=",
      returnPath: "/payment?productId=",
    },
    {
      label: "상품 ID가 여러 번 있으면 홈",
      url: "/login?productId=product-1&productId=product-2",
      returnPath: "/",
    },
    {
      label: "외부 주소가 들어와도 결제 화면",
      url: "/login?productId=%2F%2Fevil.example%3Fa%3D1",
      returnPath: "/payment?productId=%2F%2Fevil.example%3Fa%3D1",
    },
  ])("로그인한 뒤 돌아갈 곳은 $label이다", async ({ url, returnPath }) => {
    openUrl("/login?productId=before-success");
    succeedLogin(url);

    await submitLogin("password1234");

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(returnPath);
    });
  });

  it("로그인 실패 시 세션 캐시를 갱신하지 않는다", async () => {
    openUrl("/login?productId=product-1");
    vi.mocked(loginUserAction).mockResolvedValue({
      success: false,
      error: {
        status: 400,
        message: "이메일 또는 비밀번호가 올바르지 않습니다.",
      },
    });

    await submitLogin("wrongpassword");

    await waitFor(() => {
      expect(loginUserAction).toHaveBeenCalled();
    });
    expect(mutateMock).not.toHaveBeenCalled();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
