import "server-only";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/premium-feature", () => ({
  createPremiumFeatureAsAdminService: vi.fn(),
}));

import { createPremiumFeatureAsAdminService } from "@/server/data/premium-feature";
import { createPremiumFeatureAction } from "./create-premium-feature-action";

const buildFormData = (overrides?: Record<string, string>) => {
  const formData = new FormData();
  formData.set("code", "GALLERY_LIGHTBOX");
  formData.set("label", "갤러리 확대 보기");
  formData.set("description", "사진을 눌러 전체화면으로 크게 볼 수 있습니다.");
  formData.set("additionalPrice", "3000");
  formData.set("isActive", "on");
  Object.entries(overrides ?? {}).forEach(([key, value]) =>
    formData.set(key, value),
  );
  return formData;
};

describe("createPremiumFeatureAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("등록 가능 토글이 켜져 있으면 isActive: true로 넘긴다", async () => {
    await createPremiumFeatureAction(null, buildFormData());

    expect(createPremiumFeatureAsAdminService).toHaveBeenCalledWith(
      expect.objectContaining({ isActive: true }),
    );
  });

  it("등록 가능 토글이 없으면 isActive: false로 넘긴다", async () => {
    const formData = buildFormData();
    formData.delete("isActive");

    await createPremiumFeatureAction(null, formData);

    expect(createPremiumFeatureAsAdminService).toHaveBeenCalledWith(
      expect.objectContaining({ isActive: false }),
    );
  });

  it("구현되지 않은 code면 서비스를 호출하지 않고 VALIDATION을 리턴한다", async () => {
    const result = await createPremiumFeatureAction(
      null,
      buildFormData({ code: "MAP" }),
    );

    expect(result).toMatchObject({
      success: false,
      error: {
        category: "VALIDATION",
        fieldErrors: { code: expect.any(Array) },
      },
    });
    expect(createPremiumFeatureAsAdminService).not.toHaveBeenCalled();
  });
});
