import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import useSWR from "swr";
import { cache } from "swr/_internal";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock("@/server/actions/create-product-action", () => ({
  createProductAction: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
vi.mock("@/client/hooks/usePremiumFeature", () => ({
  usePremiumFeature: () => ({
    premiumFeatures: [] as unknown[],
    loading: false,
  }),
}));
vi.mock("@/client/hooks/useImageList", () => ({
  useImageList: () => ({
    items: [] as unknown[],
    add: vi.fn(),
    remove: vi.fn(),
    getUrls: (): string[] => [],
  }),
}));

import { createProductAction } from "@/server/actions/create-product-action";
import { ProductRegistrationForm } from "./ProductRegistrationForm";

describe("ProductRegistrationForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("취소 버튼 클릭 시 /admin/products로 이동한다", async () => {
    const user = userEvent.setup();
    render(<ProductRegistrationForm premiumFeatures={[]} />);

    await user.click(screen.getByRole("button", { name: "취소" }));

    expect(pushMock).toHaveBeenCalledWith("/admin/products");
  });

  it("등록에 성공하면 목록으로 돌아가기 전에 이전 상품 목록의 캐시를 비운다", async () => {
    const { result, unmount } = renderHook(() =>
      useSWR("/api/admin/products?page=1", () => "이전 목록"),
    );
    await waitFor(() => expect(result.current.data).toBe("이전 목록"));
    unmount();
    let cachedListOnPush: unknown = "이동하지 않음";
    pushMock.mockImplementationOnce(() => {
      cachedListOnPush = cache.get("/api/admin/products?page=1")?.data;
    });
    vi.mocked(createProductAction).mockResolvedValue({
      success: true,
      data: { message: "상품이 등록되었습니다." },
    });
    const { container } = render(
      <ProductRegistrationForm premiumFeatures={[]} />,
    );

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    await waitFor(() => expect(pushMock).toHaveBeenCalledOnce());
    expect(cachedListOnPush).toBeUndefined();
  });
});
