import { describe, it, expect } from "vitest";
import {
  createProductSchema,
  productSchema,
  productResponseSchema,
} from "./product";
import { INVITATION_CATEGORY } from "@/domain/product-category";

const buildValidInput = (overrides?: Record<string, unknown>) => ({
  title: "봄맞이 청첩장",
  description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
  category: INVITATION_CATEGORY,
  subCategory: "mobile-wedding-invitation",
  price: 9900,
  isPremium: false,
  isFeatured: false,
  priority: 0,
  thumbnail: "https://cdn.example.com/thumb.png",
  ...overrides,
});

describe("productSchema", () => {
  it("정상 입력은 통과한다", () => {
    const result = productSchema.safeParse(buildValidInput());

    expect(result.success).toBe(true);
  });

  it("category가 invitation이 아니면 실패한다 (business-card는 더 이상 허용되지 않음)", () => {
    const result = productSchema.safeParse(
      buildValidInput({ category: "business-card" }),
    );

    expect(result.success).toBe(false);
  });

  it("theme을 생략하면 통과한다 (optional)", () => {
    const result = productSchema.safeParse(buildValidInput());

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.theme).toBeUndefined();
    }
  });

  it("theme이 blossom/default가 아니면 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ theme: "sunset" }),
    );

    expect(result.success).toBe(false);
  });

  it("카테고리에 허용되지 않는 subCategory면 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ subCategory: "store" }),
    );

    expect(result.success).toBe(false);
  });

  it("isPremium인데 featureIds가 비어있으면 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ isPremium: true, featureIds: [] }),
    );

    expect(result.success).toBe(false);
  });

  it("isPremium이고 featureIds가 채워져 있으면 통과한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ isPremium: true, featureIds: ["feature-1"] }),
    );

    expect(result.success).toBe(true);
  });

  it("title이 비어있으면 안내 메시지와 함께 실패한다", () => {
    const result = productSchema.safeParse(buildValidInput({ title: "" }));

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({ message: "상품명을 입력해주세요." });
    }
  });

  it("description이 10자 미만이면 안내 메시지와 함께 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ description: "짧음" }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({
        message: "상품 설명은 최소 10자 이상이어야 합니다.",
      });
    }
  });

  it("subCategory가 비어있으면 안내 메시지와 함께 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ subCategory: "" }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({ message: "서브 카테고리를 선택해주세요." });
    }
  });

  it("허용되지 않는 subCategory면 전용 안내 메시지를 반환한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ subCategory: "store" }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({
        message: "해당 카테고리에서 허용되지 않는 서브 카테고리입니다.",
        path: ["subCategory"],
      });
    }
  });

  it("price가 음수면 안내 메시지와 함께 실패한다", () => {
    const result = productSchema.safeParse(buildValidInput({ price: -1 }));

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({ message: "가격은 0 이상이어야 합니다." });
    }
  });

  it("price가 0이면 통과한다 (경계값)", () => {
    const result = productSchema.safeParse(buildValidInput({ price: 0 }));

    expect(result.success).toBe(true);
  });

  it("price가 소수면 원 단위 정수 안내와 함께 실패한다", () => {
    const result = productSchema.safeParse(buildValidInput({ price: 9900.5 }));

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({
        message: "가격은 원 단위 정수로 입력해주세요.",
      });
    }
  });

  it("discount.value가 음수면 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ discount: { discountType: "rate", value: -1 } }),
    );

    expect(result.success).toBe(false);
  });

  it("rate 할인율은 1(100%)이면 통과하고 1을 초과하면 실패한다", () => {
    expect(
      productSchema.safeParse(
        buildValidInput({ discount: { discountType: "rate", value: 1 } }),
      ).success,
    ).toBe(true);
    const overLimit = productSchema.safeParse(
      buildValidInput({ discount: { discountType: "rate", value: 1.01 } }),
    );
    expect(overLimit.success).toBe(false);
    if (!overLimit.success) {
      const [issue] = overLimit.error.issues;
      expect(issue).toMatchObject({
        message: "할인율은 100% 이하여야 합니다.",
      });
    }
  });

  it("amount 할인은 가격보다 큰 값도 허용한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ discount: { discountType: "amount", value: 100_000 } }),
    );

    expect(result.success).toBe(true);
  });

  it("amount 할인액이 소수면 원 단위 정수 안내와 함께 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ discount: { discountType: "amount", value: 1000.5 } }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({
        message: "할인액은 원 단위 정수로 입력해주세요.",
      });
    }
  });

  it("discount.discountType이 rate/amount가 아니면 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ discount: { discountType: "percent", value: 0 } }),
    );

    expect(result.success).toBe(false);
  });

  it("discount를 생략하면 통과한다 (optional)", () => {
    const result = productSchema.safeParse(buildValidInput());

    expect(result.success).toBe(true);
  });

  it("status가 허용된 값이 아니면 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ status: "unknown" }),
    );

    expect(result.success).toBe(false);
  });

  it("deleted는 삭제 전용 흐름의 상태라 일반 상품 입력에서 거부한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ status: "deleted" }),
    );

    expect(result.success).toBe(false);
  });

  it("status를 생략하면 통과한다 (optional)", () => {
    const result = productSchema.safeParse(buildValidInput());

    expect(result.success).toBe(true);
  });

  it("thumbnail 문자열이 유효한 URL이 아니면 URL 안내 메시지와 함께 실패한다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ thumbnail: "not-a-file" }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({
        message: "유효한 썸네일 URL이어야 합니다.",
      });
    }
  });

  it("수정 흐름의 기존 thumbnail URL은 허용하고 잘못된 URL은 거부한다", () => {
    expect(
      productSchema.safeParse(
        buildValidInput({ thumbnail: "https://cdn.example.com/thumb.png" }),
      ).success,
    ).toBe(true);
    expect(
      productSchema.safeParse(buildValidInput({ thumbnail: "not-a-url" }))
        .success,
    ).toBe(false);
  });

  it("isPremium이고 featureIds를 아예 생략하면 실패한다 (옵션을 선택해주세요)", () => {
    const result = productSchema.safeParse(
      buildValidInput({ isPremium: true }),
    );

    expect(result.success).toBe(false);
    if (!result.success) {
      const [issue] = result.error.issues;
      expect(issue).toMatchObject({
        message: "옵션을 선택해주세요.",
        path: ["featureIds"],
      });
    }
  });

  // ── REQ-2/REQ-3: images/minQuantity/maxQuantity ──────────────────────
  describe("images/minQuantity/maxQuantity", () => {
    it("images/minQuantity/maxQuantity를 생략해도 통과한다 (default: []/1/0, invitation)", () => {
      const result = productSchema.safeParse(buildValidInput());

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.images).toEqual([]);
        expect(result.data.minQuantity).toBe(1);
        expect(result.data.maxQuantity).toBe(0);
      }
    });

    it("invitation은 images 없이 통과한다 (previewUrl이 대신함)", () => {
      const result = productSchema.safeParse(
        buildValidInput({
          category: INVITATION_CATEGORY,
          subCategory: "mobile-wedding-invitation",
        }),
      );

      expect(result.success).toBe(true);
    });

    it("물리 상품(favor 등)은 images가 비어있으면 실패한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({ category: "favor", subCategory: "candle" }),
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        const [issue] = result.error.issues;
        expect(issue).toMatchObject({
          message: "상세 이미지를 1장 이상 등록해주세요.",
          path: ["images"],
        });
      }
    });

    it("물리 상품은 업로드된 URL이 있으면 통과한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({
          category: "favor",
          subCategory: "candle",
          images: ["https://example.com/a.jpg"],
        }),
      );

      expect(result.success).toBe(true);
    });

    it("물리 상품은 유효하지 않은 이미지 URL이면 실패한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({
          category: "accessory",
          subCategory: "ring-pillow",
          images: ["not-a-url"],
        }),
      );

      expect(result.success).toBe(false);
    });

    it("maxQuantity가 minQuantity보다 작으면 실패한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({ minQuantity: 5, maxQuantity: 3 }),
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        const [issue] = result.error.issues;
        expect(issue).toMatchObject({
          message: "최대 구매 수량은 최소 구매 수량보다 크거나 같아야 합니다.",
          path: ["maxQuantity"],
        });
      }
    });

    it("maxQuantity가 minQuantity 이상이면 통과한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({ minQuantity: 3, maxQuantity: 5 }),
      );

      expect(result.success).toBe(true);
    });

    it("maxQuantity가 0(무제한)이면 minQuantity와 무관하게 통과한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({ minQuantity: 5, maxQuantity: 0 }),
      );

      expect(result.success).toBe(true);
    });

    it("minQuantity가 0이면 실패한다 (1 이상)", () => {
      const result = productSchema.safeParse(
        buildValidInput({ minQuantity: 0 }),
      );

      expect(result.success).toBe(false);
    });

    it("minQuantity가 정수가 아니면 실패한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({ minQuantity: 1.5 }),
      );

      expect(result.success).toBe(false);
    });

    it("maxQuantity가 음수면 실패한다", () => {
      const result = productSchema.safeParse(
        buildValidInput({ maxQuantity: -1 }),
      );

      expect(result.success).toBe(false);
    });
  });
});

describe("createProductSchema", () => {
  it("상품 종류를 고르지 않으면 안내 메시지와 함께 실패한다", () => {
    const result = createProductSchema.safeParse(buildValidInput());

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      message: "상품 종류를 선택해주세요.",
      path: ["productType"],
    });
  });

  it("모바일 청첩장을 실물 상품으로 입력하면 실패한다", () => {
    const result = createProductSchema.safeParse(
      buildValidInput({ productType: "physical" }),
    );

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      message: "모바일 청첩장은 디지털 상품만 선택할 수 있습니다.",
      path: ["productType"],
    });
  });

  it.each(["digital", "physical"])(
    "모바일 청첩장이 아니면 %s 상품을 통과시킨다",
    (productType) => {
      const result = createProductSchema.safeParse(
        buildValidInput({
          category: "ceremony",
          subCategory: "program-book",
          productType,
          images: ["https://example.com/a.jpg"],
        }),
      );

      expect(result.data?.productType).toBe(productType);
    },
  );
});

describe("productSchema의 상품 종류", () => {
  it("수정 입력에 섞인 상품 종류는 버린다", () => {
    const result = productSchema.safeParse(
      buildValidInput({ productType: "physical" }),
    );

    expect(result.success).toBe(true);
    expect(result.data).not.toHaveProperty("productType");
  });
});

const buildValidProduct = (overrides?: Record<string, unknown>) => ({
  id: "507f1f77bcf86cd799439011",
  title: "봄맞이 청첩장",
  description: "봄 시즌 한정 모바일 청첩장 템플릿입니다.",
  thumbnail: "https://example.com/thumbnail.jpg",
  price: 9900,
  productType: "digital",
  category: INVITATION_CATEGORY,
  subCategory: "mobile-wedding-invitation",
  isPremium: false,
  featureIds: [] as string[],
  isFeatured: false,
  priority: 0,
  likesCount: 0,
  views: 0,
  salesCount: 0,
  discount: { discountType: "rate", value: 0 },
  status: "active",
  isLiked: false,
  discountedPrice: 9900,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  deletedAt: null as string | null,
  images: [] as string[],
  minQuantity: 1,
  maxQuantity: 0,
  ...overrides,
});

describe("productResponseSchema", () => {
  it("deletedAt이 null이면 통과한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ deletedAt: null }),
    );

    expect(result.success).toBe(true);
  });

  it("deletedAt이 ISO date string이면 통과한다", () => {
    const iso = "2026-01-01T00:00:00.000Z";
    const result = productResponseSchema.safeParse(
      buildValidProduct({ deletedAt: iso }),
    );

    expect(result.success).toBe(true);
    expect(result.data?.deletedAt).toBe(iso);
  });

  it("deletedAt 필드가 아예 없으면 실패한다 (더 이상 optional이 아님)", () => {
    const data = buildValidProduct();
    delete (data as { deletedAt?: unknown }).deletedAt;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(false);
  });

  it("deletedAt이 ISO date string이 아니면 실패한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ deletedAt: "not-a-date" }),
    );

    expect(result.success).toBe(false);
  });

  it("category가 invitation이 아니면 실패한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ category: "business-card" }),
    );

    expect(result.success).toBe(false);
  });

  it("theme이 정해진 테마가 아니면 실패한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ theme: "sunset" }),
    );

    expect(result.success).toBe(false);
  });

  it("theme이 blossom이면 통과한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ theme: "blossom" }),
    );

    expect(result.success).toBe(true);
  });

  it("theme을 생략하면 통과한다 (optional)", () => {
    const data = buildValidProduct();
    delete (data as { theme?: unknown }).theme;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(true);
  });

  it("discount 필드가 없으면 실패한다 (optional 아님)", () => {
    const data = buildValidProduct();
    delete (data as { discount?: unknown }).discount;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(false);
  });

  it("discount.discountType이 rate/amount가 아니면 실패한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ discount: { discountType: "percent", value: 0 } }),
    );

    expect(result.success).toBe(false);
  });

  it("status가 허용된 값이 아니면 실패한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ status: "unknown" }),
    );

    expect(result.success).toBe(false);
  });

  it("삭제된 상품 응답의 deleted 상태를 허용한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ status: "deleted" }),
    );

    expect(result.success).toBe(true);
  });

  it("status가 없으면 실패한다 (optional 아님)", () => {
    const data = buildValidProduct();
    delete (data as { status?: unknown }).status;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(false);
  });

  it("likesCount가 숫자가 아니면 실패한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ likesCount: "1" }),
    );

    expect(result.success).toBe(false);
  });

  it("previewUrl이 문자열이 아니면 실패한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ previewUrl: 123 }),
    );

    expect(result.success).toBe(false);
  });

  it("previewUrl을 생략하면 통과한다 (optional)", () => {
    const data = buildValidProduct();
    delete (data as { previewUrl?: unknown }).previewUrl;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(true);
  });

  // ── REQ-2: images/minQuantity/maxQuantity — 셋 다 non-optional 계약(§8 #3) ──
  it("images 필드가 없으면 실패한다 (optional 아님)", () => {
    const data = buildValidProduct();
    delete (data as { images?: unknown }).images;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(false);
  });

  it("minQuantity 필드가 없으면 실패한다 (optional 아님)", () => {
    const data = buildValidProduct();
    delete (data as { minQuantity?: unknown }).minQuantity;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(false);
  });

  it("maxQuantity 필드가 없으면 실패한다 (optional 아님)", () => {
    const data = buildValidProduct();
    delete (data as { maxQuantity?: unknown }).maxQuantity;

    const result = productResponseSchema.safeParse(data);

    expect(result.success).toBe(false);
  });

  it("images는 문자열 배열이어야 한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({ images: [123] }),
    );

    expect(result.success).toBe(false);
  });

  it("images/minQuantity/maxQuantity가 정상 값이면 통과한다", () => {
    const result = productResponseSchema.safeParse(
      buildValidProduct({
        images: ["https://example.com/a.jpg", "https://example.com/b.jpg"],
        minQuantity: 2,
        maxQuantity: 10,
      }),
    );

    expect(result.success).toBe(true);
  });
});
