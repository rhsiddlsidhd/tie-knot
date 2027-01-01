import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TestSWR } from "@test/support/setup/test-swr";
import type { ProductLike } from "@/domain/product";

const { useAuthMock, fetcherMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetcherMock: vi.fn(),
}));

vi.mock("@/server/actions/toggle-product-like-action", () => ({
  toggleProductLikeAction: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn() },
}));

vi.mock("@/client/hooks/useAuth", () => ({
  useAuth: useAuthMock,
}));

vi.mock("@/client/fetcher", () => ({ fetcher: fetcherMock }));

import { toast } from "sonner";
import { toggleProductLikeAction } from "@/server/actions/toggle-product-like-action";
import { ProductLikeBadge } from "./ProductLikeBadge";

const signIn = (userId = "user-1") =>
  useAuthMock.mockReturnValue({
    session: { role: "USER", email: "a@b.com", userId },
    isLoading: false,
    isError: false,
  });

const badge = <ProductLikeBadge productId="product-1" />;
const renderBadge = () => render(badge, { wrapper: TestSWR });
const getLikeButton = () => screen.getByRole("button", { name: "좋아요" });

describe("ProductLikeBadge", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    useAuthMock.mockReturnValue({
      session: null,
      isLoading: false,
      isError: false,
    });
    fetcherMock.mockResolvedValue({ isLiked: false } satisfies ProductLike);
    vi.mocked(toggleProductLikeAction).mockResolvedValue({
      success: true,
      data: { message: "좋아요 업데이트에 성공하였습니다." },
    });
  });

  it("로그인하지 않았으면 조회하지 않고, 누르면 로그인 안내만 띄운다", async () => {
    renderBadge();

    await userEvent.click(getLikeButton());

    expect(toast.error).toHaveBeenCalledWith(
      "좋아요를 누르려면 로그인이 필요합니다.",
    );
    expect(fetcherMock).not.toHaveBeenCalled();
    expect(toggleProductLikeAction).not.toHaveBeenCalled();
  });

  it.each([
    { condition: "확인하는 동안", isLoading: true, isError: false },
    { condition: "확인하지 못하면", isLoading: false, isError: true },
  ])("로그인 여부를 $condition 버튼을 막는다", ({ isLoading, isError }) => {
    useAuthMock.mockReturnValue({ session: null, isLoading, isError });

    renderBadge();

    expect(getLikeButton()).toBeDisabled();
  });

  it("좋아요 여부를 조회하는 동안 버튼을 막고, 끝나면 푼다", async () => {
    signIn();
    const request = Promise.withResolvers<ProductLike>();
    fetcherMock.mockReturnValue(request.promise);

    renderBadge();

    expect(getLikeButton()).toBeDisabled();
    expect(fetcherMock).toHaveBeenCalledWith("/api/products/product-1/like");

    await act(async () => {
      request.resolve({ isLiked: false });
      await request.promise;
    });

    expect(getLikeButton()).toBeEnabled();
  });

  it("좋아요 여부를 조회하지 못하면 버튼을 막아 둔다", async () => {
    signIn();
    const request = Promise.withResolvers<ProductLike>();
    fetcherMock.mockReturnValue(request.promise);
    renderBadge();

    await act(async () => {
      request.reject({ status: 500, message: "서버 오류" });
      await request.promise.catch(() => undefined);
    });

    expect(getLikeButton()).toBeDisabled();
  });

  it("이미 좋아요한 상품은 눌린 상태로 보이고, 누르면 취소된다", async () => {
    signIn();
    fetcherMock.mockResolvedValue({ isLiked: true });
    vi.mocked(toggleProductLikeAction).mockImplementation(async () => {
      fetcherMock.mockResolvedValue({ isLiked: false });
      return { success: true, data: { message: "성공" } };
    });
    renderBadge();
    await waitFor(() =>
      expect(getLikeButton()).toHaveAttribute("aria-pressed", "true"),
    );

    await userEvent.click(getLikeButton());

    await waitFor(() => expect(fetcherMock).toHaveBeenCalledTimes(2));
    expect(getLikeButton()).toHaveAttribute("aria-pressed", "false");
    expect(toggleProductLikeAction).toHaveBeenCalledExactlyOnceWith(
      "product-1",
    );
  });

  it("누르면 서버 응답을 기다리지 않고 바로 눌린 상태로 바뀐다", async () => {
    signIn();
    vi.mocked(toggleProductLikeAction).mockReturnValue(new Promise(() => {}));
    renderBadge();
    await waitFor(() => expect(getLikeButton()).toBeEnabled());

    await userEvent.click(getLikeButton());

    expect(getLikeButton()).toHaveAttribute("aria-pressed", "true");
  });

  it("응답이 오기 전에 다시 누르면 취소까지 요청하고, 끝난 뒤에도 취소된 상태다", async () => {
    signIn();
    const responses = [
      Promise.withResolvers<void>(),
      Promise.withResolvers<void>(),
    ];
    let requestCount = 0;
    vi.mocked(toggleProductLikeAction).mockImplementation(async () => {
      await responses[requestCount++]?.promise;
      return { success: true, data: { message: "성공" } };
    });
    renderBadge();
    await waitFor(() => expect(getLikeButton()).toBeEnabled());

    await userEvent.click(getLikeButton());
    await userEvent.click(getLikeButton());

    expect(toggleProductLikeAction).toHaveBeenCalledTimes(2);
    expect(getLikeButton()).toHaveAttribute("aria-pressed", "false");

    // 재조회가 끝나기 전에도 먼저 보낸 요청의 결과가 화면을 되돌리지 않아야 한다.
    fetcherMock.mockReturnValue(new Promise(() => {}));
    await act(async () => responses[0]?.resolve());
    expect(getLikeButton()).toHaveAttribute("aria-pressed", "false");
    await act(async () => responses[1]?.resolve());
    expect(getLikeButton()).toHaveAttribute("aria-pressed", "false");
  });

  it("변경한 뒤 다시 조회한 결과가 화면과 다르면 서버의 값을 보여준다", async () => {
    signIn();
    renderBadge();
    await waitFor(() => expect(getLikeButton()).toBeEnabled());

    // 다른 탭에서 먼저 눌러 둔 상품이라 이번 요청은 서버에서 취소로 처리된다.
    await userEvent.click(getLikeButton());

    await waitFor(() => expect(fetcherMock).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(getLikeButton()).toHaveAttribute("aria-pressed", "false"),
    );
  });

  it.each([
    {
      condition: "거절되면",
      stubFailure: () =>
        vi.mocked(toggleProductLikeAction).mockResolvedValue({
          success: false,
          error: { status: 404, message: "상품을 찾을 수 없습니다." },
        }),
      message: "상품을 찾을 수 없습니다.",
    },
    {
      condition: "서버에 닿지 못하면",
      stubFailure: () =>
        vi
          .mocked(toggleProductLikeAction)
          .mockRejectedValue(new TypeError("Failed to fetch")),
      message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
    },
  ])(
    "변경이 $condition 이전 상태로 돌리고 오류를 안내한다",
    async ({ stubFailure, message }) => {
      signIn();
      fetcherMock.mockResolvedValue({ isLiked: true });
      stubFailure();
      renderBadge();
      await waitFor(() => expect(getLikeButton()).toBeEnabled());
      // 재조회가 아니라 되돌리기로 이전 상태가 되는지 본다.
      fetcherMock.mockReturnValue(new Promise(() => {}));

      await userEvent.click(getLikeButton());

      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
      expect(getLikeButton()).toHaveAttribute("aria-pressed", "true");
    },
  );

  it("다른 회원으로 바뀌면 이전 회원의 값을 보이지 않고 다시 조회한다", async () => {
    signIn("user-1");
    fetcherMock.mockResolvedValue({ isLiked: true });
    const { rerender } = renderBadge();
    await waitFor(() =>
      expect(getLikeButton()).toHaveAttribute("aria-pressed", "true"),
    );

    signIn("user-2");
    fetcherMock.mockReturnValue(new Promise(() => {}));
    rerender(<ProductLikeBadge productId="product-1" className="mt-1" />);

    expect(getLikeButton()).toHaveAttribute("aria-pressed", "false");
    expect(getLikeButton()).toBeDisabled();
    expect(fetcherMock).toHaveBeenCalledTimes(2);
  });
});
