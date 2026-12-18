import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

import { ProductRegistrationFormSection } from "./ProductRegistrationFormSection";

describe("ProductRegistrationFormSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("취소 버튼 클릭 시 /admin/products로 이동한다", async () => {
    const user = userEvent.setup();
    render(<ProductRegistrationFormSection premiumFeatures={[]} />);

    await user.click(screen.getByRole("button", { name: "취소" }));

    expect(pushMock).toHaveBeenCalledWith("/admin/products");
  });
});
