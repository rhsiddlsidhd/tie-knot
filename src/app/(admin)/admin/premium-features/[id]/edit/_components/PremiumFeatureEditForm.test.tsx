import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import useSWR from "swr";
import { cache } from "swr/_internal";
import type { PremiumFeature } from "@/domain/premium-feature";

const { routerPushMock } = vi.hoisted(() => ({ routerPushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock }),
}));
vi.mock("@/server/actions/update-premium-feature-action", () => ({
  updatePremiumFeatureAction: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { updatePremiumFeatureAction } from "@/server/actions/update-premium-feature-action";
import { toast } from "sonner";
import { PremiumFeatureEditForm } from "./PremiumFeatureEditForm";

const buildFeature = (overrides?: Partial<PremiumFeature>): PremiumFeature => ({
  id: "feature-1",
  code: "GALLERY_LIGHTBOX",
  label: "방명록",
  description: "방명록 기능",
  additionalPrice: 3000,
  isActive: true,
  createdAt: new Date("2026-08-01T00:00:00.000Z").toISOString(),
  ...overrides,
});

const submit = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "기능 수정" }));
};

describe("PremiumFeatureEditForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("기존 프리미엄 기능 값을 각 필드의 기본값으로 렌더링한다", () => {
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    expect(screen.getByLabelText(/기능 이름/)).toHaveValue("방명록");
    expect(screen.getByLabelText(/기능 설명/)).toHaveValue("방명록 기능");
    expect(screen.getByLabelText(/추가 비용/)).toHaveValue(3000);
  });

  it.each([true, false])(
    "등록 가능 토글이 기존 isActive 값(%s)을 따른다",
    (isActive) => {
      render(
        <PremiumFeatureEditForm premiumFeature={buildFeature({ isActive })} />,
      );

      expect(screen.getByRole("switch", { name: /등록 가능/ })).toHaveAttribute(
        "aria-checked",
        String(isActive),
      );
    },
  );

  it("기능 코드는 수정할 수 없고 현재 값을 표시만 한다", () => {
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    expect(screen.getByText("GALLERY_LIGHTBOX")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /기능 코드/ })).toBeNull();
    expect(screen.queryByRole("combobox", { name: /기능 코드/ })).toBeNull();
  });

  it("취소 링크는 기능 목록으로 이동한다", () => {
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    expect(screen.getByRole("link", { name: "취소" })).toHaveAttribute(
      "href",
      "/admin/premium-features",
    );
  });

  it("저장에 성공하면 기능 id와 코드를 함께 보내고, 성공 메시지를 알린 뒤 기능 목록으로 이동한다", async () => {
    vi.mocked(updatePremiumFeatureAction).mockResolvedValue({
      success: true,
      data: { message: "프리미엄 기능이 수정되었습니다." },
    });
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    await submit();

    await waitFor(() =>
      expect(routerPushMock).toHaveBeenCalledExactlyOnceWith(
        "/admin/premium-features",
      ),
    );
    expect(toast.success).toHaveBeenCalledWith(
      "프리미엄 기능이 수정되었습니다.",
    );
    const formData = vi.mocked(updatePremiumFeatureAction).mock.calls[0]?.[1];
    expect(formData?.get("featureId")).toBe("feature-1");
    expect(formData?.get("code")).toBe("GALLERY_LIGHTBOX");
  });

  it("저장에 성공하면 목록으로 돌아가기 전에 이전 기능 목록의 캐시를 비운다", async () => {
    const { result, unmount } = renderHook(() =>
      useSWR("/api/admin/premium-features?page=1", () => "이전 목록"),
    );
    await waitFor(() => expect(result.current.data).toBe("이전 목록"));
    unmount();
    let cachedListOnPush: unknown = "이동하지 않음";
    routerPushMock.mockImplementationOnce(() => {
      cachedListOnPush = cache.get("/api/admin/premium-features?page=1")?.data;
    });
    vi.mocked(updatePremiumFeatureAction).mockResolvedValue({
      success: true,
      data: { message: "프리미엄 기능이 수정되었습니다." },
    });
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    await submit();

    await waitFor(() => expect(routerPushMock).toHaveBeenCalledOnce());
    expect(cachedListOnPush).toBeUndefined();
  });

  it("저장하는 동안 버튼을 막고 문구를 바꾼다", async () => {
    let finish = () => {};
    vi.mocked(updatePremiumFeatureAction).mockReturnValue(
      new Promise((resolve) => {
        finish = () =>
          resolve({ success: true, data: { message: "수정되었습니다." } });
      }),
    );
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    await submit();

    expect(
      await screen.findByRole("button", { name: "수정 중..." }),
    ).toBeDisabled();

    // 끝나지 않은 전환은 다음 테스트의 갱신까지 붙잡으므로 끝낸다.
    finish();
    expect(
      await screen.findByRole("button", { name: "기능 수정" }),
    ).toBeEnabled();
  });

  it("필드 에러 없는 실패면 에러 메시지를 알리고 이동하지 않는다", async () => {
    vi.mocked(updatePremiumFeatureAction).mockResolvedValue({
      success: false,
      error: {
        status: 500,
        message: "알 수 없는 오류가 발생했습니다.",
      },
    });
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    await submit();

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "알 수 없는 오류가 발생했습니다.",
      ),
    );
    expect(routerPushMock).not.toHaveBeenCalled();
  });

  it("필드 에러가 있는 실패면 알림 대신 각 필드 아래에 표시한다", async () => {
    vi.mocked(updatePremiumFeatureAction).mockResolvedValue({
      success: false,
      error: {
        status: 400,
        message: "입력값을 확인해주세요",
        errors: {
          code: ["코드 형식이 올바르지 않습니다."],
          label: ["기능 이름을 입력해주세요."],
          description: ["설명은 최소 10자 이상이어야 합니다."],
          additionalPrice: ["추가 비용은 0 이상이어야 합니다."],
        },
      },
    });
    render(<PremiumFeatureEditForm premiumFeature={buildFeature()} />);

    await submit();

    expect(
      await screen.findByText("코드 형식이 올바르지 않습니다."),
    ).toBeInTheDocument();
    expect(screen.getByText("기능 이름을 입력해주세요.")).toBeInTheDocument();
    expect(
      screen.getByText("설명은 최소 10자 이상이어야 합니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("추가 비용은 0 이상이어야 합니다."),
    ).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(routerPushMock).not.toHaveBeenCalled();
  });
});
