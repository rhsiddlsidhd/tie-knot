import "server-only";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/data/product", () => ({
  updateProduct: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { updateProduct } from "@/server/data/product";
import { ROUTES } from "@/domain/route";
import { DISCOUNT_TYPE } from "@/domain/product";
import { updateProductAction } from "./update-product-action";

const buildFormData = (overrides?: Record<string, string>): FormData => {
  const formData = new FormData();
  const entries: Record<string, string> = {
    title: "테스트 샘플 상품",
    description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
    category: "invitation",
    subCategory: "mobile-wedding-invitation",
    status: "inactive",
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

describe("updateProductAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("미리보기 입력이 없으면 기존 URL을 지우는 값을 전달하지 않는다", async () => {
    await updateProductAction("product-1", null, buildFormData());
    expect(vi.mocked(updateProduct).mock.calls[0]?.[1]).not.toHaveProperty(
      "currentPreviewUrl",
    );
  });

  it("요청에 섞은 상품 종류는 서비스에 전달하지 않는다", async () => {
    await updateProductAction(
      "product-1",
      null,
      buildFormData({ productType: "physical" }),
    );

    expect(vi.mocked(updateProduct).mock.calls[0]?.[1]).not.toHaveProperty(
      "productType",
    );
  });

  it("수정 성공 시 상세·목록과 홈을 재검증한다", async () => {
    const result = await updateProductAction(
      "product-1",
      null,
      buildFormData(),
    );

    expect(updateProduct).toHaveBeenCalledOnce();
    // status·category·subCategory 수정은 가용 서브카테고리 집합을 바꾼다.
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.home);
    expect(revalidatePath).toHaveBeenCalledWith(ROUTES.products.root);
    expect(revalidatePath).toHaveBeenCalledWith(
      ROUTES.products.detail("invitation", "product-1"),
    );
    expect(result.success).toBe(true);
  });

  it("옛 화면이 보낸 프리미엄 값은 서비스에 전달하지 않는다", async () => {
    await updateProductAction(
      "product-1",
      null,
      buildFormData({ isPremium: "true", featureIds: "feature-1" }),
    );

    expect(updateProduct).toHaveBeenCalledOnce();
    const input = vi.mocked(updateProduct).mock.calls[0]?.[1];
    expect(input).not.toHaveProperty("isPremium");
    expect(input).not.toHaveProperty("featureIds");
  });

  it("검증 실패면 서비스 호출과 재검증 없이 필드 에러를 반환한다", async () => {
    const result = await updateProductAction(
      "product-1",
      null,
      buildFormData({ subCategory: "candle" }),
    );

    expect(updateProduct).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      success: false,
      error: {
        status: 400,
        errors: { subCategory: expect.any(Array) },
      },
    });
  });
});
