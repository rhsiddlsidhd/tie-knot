import "server-only";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  createProduct: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { createProduct } from "@/server/data/product";
import { DISCOUNT_TYPE } from "@/domain/product";
import { createProductAction } from "./create-product-action";

// ProductSchema를 실제로 통과하는 최소 입력. 초대장(invitation)은 images 없이도
// 판매가 성립해 상세 이미지를 비워둘 수 있다.
const buildFormData = (overrides?: Record<string, string>): FormData => {
  const formData = new FormData();
  const entries: Record<string, string> = {
    title: "테스트 샘플 상품",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    category: "invitation",
    subCategory: "mobile-wedding-invitation",
    productType: "digital",
    price: "9900",
    isFeatured: "false",
    priority: "0",
    thumbnail: "https://example.com/thumbnail.jpg",
    "discount.discountType": DISCOUNT_TYPE.RATE,
    "discount.value": "0",
    ...overrides,
  };
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
};

describe("createProductAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createProduct).mockResolvedValue(undefined);
  });

  it("등록 성공 시 관리자 목록과 /products 아래 전체, 홈을 재검증한다", async () => {
    const result = await createProductAction(null, buildFormData());

    expect(createProduct).toHaveBeenCalledOnce();
    expect(vi.mocked(createProduct).mock.calls[0]?.[0]).not.toHaveProperty(
      "previewUrl",
    );
    // 홈의 신상품이 ISR 주기를 기다리지 않고 바로 반영되어야 한다.
    expect(vi.mocked(revalidatePath).mock.calls).toHaveLength(3);
    expect(vi.mocked(revalidatePath).mock.calls).toEqual(
      expect.arrayContaining([
        ["/admin/products"],
        ["/(public)/products", "layout"],
        ["/"],
      ]),
    );
    expect(result.success).toBe(true);
  });

  it("상품 종류를 고르지 않으면 등록하지 않는다", async () => {
    const formData = buildFormData();
    formData.delete("productType");

    const result = await createProductAction(null, formData);

    expect(createProduct).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      success: false,
      error: { errors: { productType: ["상품 종류를 선택해주세요."] } },
    });
  });

  it("모바일 청첩장을 실물 상품으로 보내면 등록하지 않는다", async () => {
    const result = await createProductAction(
      null,
      buildFormData({ productType: "physical" }),
    );

    expect(createProduct).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      success: false,
      error: { errors: { productType: expect.any(Array) } },
    });
  });

  it("옛 화면이 보낸 프리미엄 값은 서비스에 전달하지 않는다", async () => {
    await createProductAction(
      null,
      buildFormData({ isPremium: "true", featureIds: "feature-1" }),
    );

    expect(createProduct).toHaveBeenCalledOnce();
    const input = vi.mocked(createProduct).mock.calls[0]?.[0];
    expect(input).not.toHaveProperty("isPremium");
    expect(input).not.toHaveProperty("featureIds");
  });

  it("검증 실패면 서비스 호출과 재검증 없이 필드 에러를 반환한다", async () => {
    const result = await createProductAction(
      null,
      buildFormData({ description: "짧다" }),
    );

    expect(createProduct).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      success: false,
      error: {
        status: 400,
        errors: { description: expect.any(Array) },
      },
    });
  });

  it("서비스가 실패하면 재검증하지 않는다", async () => {
    vi.mocked(createProduct).mockRejectedValueOnce(new Error("boom"));

    const result = await createProductAction(null, buildFormData());

    expect(result.success).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
