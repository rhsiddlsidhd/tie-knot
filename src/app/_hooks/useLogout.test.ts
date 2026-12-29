import { createElement, type ReactNode } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/server/actions/logout-user-action", () => ({
  logoutUserAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { createAppStore } from "@/client/stores/create-app-store";
import { AppStoreContext } from "@/client/stores/StoreProvider";
import type { ResumePayment } from "@/domain/checkout";
import { logoutUserAction } from "@/server/actions/logout-user-action";
import { toast } from "sonner";
import { useLogout } from "./useLogout";

const order = { productId: "product-1", quantity: 2, featureIds: ["f-1"] };
const resumePayment: ResumePayment = {
  merchantUid: "ORDER-1",
  finalPrice: 12000,
  payMethod: "CARD",
  buyerName: "이전 사용자",
  buyerEmail: "previous@example.com",
  buyerPhone: "010-1234-5678",
  title: "청첩장",
  productType: "digital",
  userId: "user-1",
  productId: "product-1",
  message: "",
  thumbnail: "https://example.com/thumbnail.png",
  originalPrice: 12000,
  discountedPrice: 12000,
  discountAmount: 0,
  optionsTotalPrice: 0,
  quantity: 1,
  selectedFeatures: [],
};

const readStoredState = () =>
  JSON.parse(sessionStorage.getItem("order-storage") ?? "null")?.state;

const renderLogout = () => {
  const store = createAppStore();
  store.setState({ order, resumePayment });
  const { result } = renderHook(() => useLogout(), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(AppStoreContext.Provider, { value: store }, children),
  });
  return { store, result };
};

describe("useLogout", () => {
  const assignMock = vi.fn();
  const reloadMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("location", { assign: assignMock, reload: reloadMock });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  describe("로그아웃에 성공하면", () => {
    beforeEach(() => {
      vi.mocked(logoutUserAction).mockResolvedValue({
        success: true,
        data: null,
      });
    });

    it("저장된 주문과 결제 정보를 지운다", async () => {
      const { store, result } = renderLogout();
      expect(readStoredState()).toEqual({ order, resumePayment });

      await act(() => result.current.logout());

      expect(store.getState()).toMatchObject({
        order: null,
        resumePayment: null,
      });
      expect(readStoredState()).toEqual({ order: null, resumePayment: null });
    });

    it("알림 없이 홈을 전체 새로고침으로 연다", async () => {
      const { result } = renderLogout();

      await act(() => result.current.logout());

      expect(assignMock).toHaveBeenCalledExactlyOnceWith("/");
      expect(toast.success).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("이전 화면이 뒤로 가기 캐시에서 복원될 때만 새로고침한다", async () => {
      const { result } = renderLogout();

      await act(() => result.current.logout());

      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: false }),
      );
      expect(reloadMock).not.toHaveBeenCalled();

      window.dispatchEvent(
        new PageTransitionEvent("pageshow", { persisted: true }),
      );
      expect(reloadMock).toHaveBeenCalled();
    });
  });

  it("로그아웃에 실패하면 오류만 알리고 주문 데이터와 화면을 그대로 둔다", async () => {
    vi.mocked(logoutUserAction).mockResolvedValue({
      success: false,
      error: {
        status: 500,
        message: "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
      },
    });
    const { store, result } = renderLogout();

    await act(() => result.current.logout());

    expect(toast.error).toHaveBeenCalledWith(
      "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.",
    );
    expect(store.getState()).toMatchObject({ order, resumePayment });
    expect(readStoredState()).toEqual({ order, resumePayment });
    expect(assignMock).not.toHaveBeenCalled();
  });
});
