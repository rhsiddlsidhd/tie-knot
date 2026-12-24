import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppError } from "@/domain/error";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  attachPremiumFeatureToProduct: vi.fn(),
  detachPremiumFeatureFromProduct: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import {
  attachPremiumFeatureToProduct,
  detachPremiumFeatureFromProduct,
} from "@/server/data/product";
import { setProductPremiumFeatureAction } from "./set-product-premium-feature-action";

describe("setProductPremiumFeatureAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("attached가 true면 연결 서비스를 호출한다", async () => {
    const result = await setProductPremiumFeatureAction(
      "feature-1",
      "product-1",
      true,
    );

    expect(attachPremiumFeatureToProduct).toHaveBeenCalledWith(
      "product-1",
      "feature-1",
    );
    expect(detachPremiumFeatureFromProduct).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
  });

  it("attached가 false면 해제 서비스를 호출한다", async () => {
    const result = await setProductPremiumFeatureAction(
      "feature-1",
      "product-1",
      false,
    );

    expect(detachPremiumFeatureFromProduct).toHaveBeenCalledWith(
      "product-1",
      "feature-1",
    );
    expect(attachPremiumFeatureToProduct).not.toHaveBeenCalled();
    expect(result.success).toBe(true);
  });

  it("성공하면 기능별 상품 연결 경로를 재검증한다", async () => {
    await setProductPremiumFeatureAction("feature-1", "product-1", true);

    expect(revalidatePath).toHaveBeenCalledWith(
      "/admin/premium-features/feature-1/products",
    );
  });

  it("마지막 기능이라 막히면 실패 응답으로 바꾸고 재검증하지 않는다", async () => {
    vi.mocked(detachPremiumFeatureFromProduct).mockRejectedValue(
      new AppError("VALIDATION", "마지막 프리미엄 기능이라 뗄 수 없습니다."),
    );

    const result = await setProductPremiumFeatureAction(
      "feature-1",
      "product-1",
      false,
    );

    expect(result.success).toBe(false);
    expect(result.success === false && result.error.message).toBe(
      "마지막 프리미엄 기능이라 뗄 수 없습니다.",
    );
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
