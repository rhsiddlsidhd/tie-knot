import "server-only";
import { assert, describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { FeatureModel } from "@/server/db/feature";
import {
  buildPremiumFeatureInput,
  buildPremiumFeatureDocumentInput,
} from "@test/support/factories/premium-feature";
import { buildProductInput } from "@test/support/factories/build-product-input";
import {
  addProductLike,
  insertProduct,
  softDeleteProduct,
} from "@test/support/setup/seed-product";
import { clearCollections } from "@test/support/setup/clear-collections";
import { AppError } from "@/domain/error";
import { INVITATION_CATEGORY } from "@/domain/product-category";
import {
  ProductModel,
  MobileInvitationProductModel,
} from "@/server/db/product";
import { UserModel } from "@/server/db/user";
import { getCookie } from "@/server/data/cookie";
import { encrypt } from "@/server/data/jwt/encrypt";
import { buildUserDocumentInput } from "@test/support/factories/user";

const { deleteProductAsset } = vi.hoisted(() => ({
  deleteProductAsset: vi.fn(),
}));
vi.mock("@/server/integrations/cloudinary/delete-product-asset", () => ({
  deleteProductAsset,
}));
// requireAdmin은 대체하지 않는다. 세션 입력(쿠키)만 제공한다.
vi.mock("@/server/data/cookie", () => ({ getCookie: vi.fn() }));

import {
  attachPremiumFeatureToProduct,
  detachPremiumFeatureFromProduct,
  listAdminFeatureProductBindings,
  findProduct,
  incrementProductViews,
  listAdminProducts,
  listAdminDeletedProducts,
  findAdminProduct,
  restoreProduct,
  forceDeleteProduct,
  listPublicProducts,
  listAvailableSubCategories,
  listPopularProducts,
  listNewProducts,
  searchProducts,
  findProductOrderTerms,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct,
  toggleProductLike,
} from "@/server/data/product";

beforeEach(async () => {
  await dbConnect();
  await clearCollections();
  deleteProductAsset.mockReset().mockResolvedValue(undefined);
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe("product", () => {
  describe("createProduct", () => {
    beforeEach(async () => {
      await signIn("ADMIN");
    });

    it("정상 데이터로 상품을 생성한다", async () => {
      const input = buildProductInput();

      await createProduct(input);

      const saved = await ProductModel.findOne({ title: input.title }).lean();
      expect(saved).not.toBeNull();
    });

    it("Mongoose 경계에서도 100%를 초과하는 rate 할인을 거부한다", async () => {
      const input = buildProductInput({
        discount: { discountType: "rate", value: 1.01 },
      });

      await expect(createProduct(input)).rejects.toMatchObject({
        code: "INTERNAL",
      });
      expect(await ProductModel.findOne({ title: input.title })).toBeNull();
    });

    it("필수 필드 누락으로 mongoose 검증 실패 시 AppError(INTERNAL)를 던진다", async () => {
      const input = buildProductInput({
        title: undefined as unknown as string,
      });

      await expect(createProduct(input)).rejects.toBeInstanceOf(AppError);
      await expect(createProduct(input)).rejects.toMatchObject({
        code: "INTERNAL",
      });
    });

    it("invitation 카테고리는 previewUrl이 discriminator 스키마에 실제로 저장된다", async () => {
      const input = buildProductInput({
        previewUrl: "https://example.com/preview.jpg",
      });

      await createProduct(input);

      const saved = await MobileInvitationProductModel.findOne({
        title: input.title,
      }).lean();
      expect(saved?.previewUrl).toBe("https://example.com/preview.jpg");
      expect(saved?.productType).toBe("digital");
    });

    it("실물 카테고리 상품은 physical로 저장하고 초대장 전용 필드는 저장하지 않는다", async () => {
      const input = buildProductInput({
        category: "favor",
        subCategory: "candle",
        previewUrl: "https://example.com/preview.jpg",
      });

      await createProduct(input);

      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      expect(saved.productType).toBe("physical");
      expect(saved).not.toHaveProperty("previewUrl");
      expect(saved).not.toHaveProperty("theme");
    });

    it("모바일 청첩장을 실물 상품으로 등록하면 거절하고 저장하지 않는다", async () => {
      const input = buildProductInput({ productType: "physical" });

      await expect(createProduct(input)).rejects.toMatchObject({
        code: "VALIDATION",
      });
      expect(await ProductModel.countDocuments()).toBe(0);
    });

    it("모바일 청첩장이 아닌 디지털 상품은 digital로 저장하고 미리보기 주소는 저장하지 않는다", async () => {
      const input = buildProductInput({
        category: "ceremony",
        subCategory: "program-book",
        productType: "digital",
        previewUrl: "https://example.com/preview.jpg",
      });

      await createProduct(input);

      const saved = await MobileInvitationProductModel.findOne({
        title: input.title,
      })
        .lean()
        .orFail();
      expect(saved.productType).toBe("digital");
      expect(saved).not.toHaveProperty("previewUrl");
    });

    it("theme을 지정하지 않으면 기본값 default가 저장된다", async () => {
      const input = buildProductInput();

      await createProduct(input);

      const saved = await MobileInvitationProductModel.findOne({
        title: input.title,
      }).lean();
      expect(saved?.theme).toBe("default");
    });

    it("theme을 지정하면 그 값으로 저장된다", async () => {
      const input = buildProductInput({ theme: "blossom" });

      await createProduct(input);

      const saved = await MobileInvitationProductModel.findOne({
        title: input.title,
      }).lean();
      expect(saved?.theme).toBe("blossom");
    });

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition $category로 거절하고 상품을 저장하지 않는다",
      async ({ role, code }) => {
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(createProduct(buildProductInput())).rejects.toMatchObject({
          code,
        });
        expect(await ProductModel.countDocuments()).toBe(0);
      },
    );
  });

  describe("findProduct", () => {
    it("존재하는 id면 상품을 리턴한다", async () => {
      const input = buildProductInput({ title: "조회 대상 상품" });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await findProduct(saved._id.toString());

      expect(result?.title).toBe("조회 대상 상품");
    });

    it("존재하지 않는 id면 null을 리턴한다", async () => {
      const missingId = new mongoose.Types.ObjectId().toString();

      const result = await findProduct(missingId);

      expect(result).toBeNull();
    });

    it("id 형식이 잘못되면 null을 리턴한다", async () => {
      const result = await findProduct("not-a-valid-id");

      expect(result).toBeNull();
    });

    it("userId가 좋아요 목록에 있으면 isLiked를 true로 리턴한다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      const userId = new mongoose.Types.ObjectId().toString();
      await addProductLike(saved._id.toString(), userId);

      const result = await findProduct(saved._id.toString(), userId);

      expect(result?.isLiked).toBe(true);
      expect(result?.likesCount).toBe(1);
      // 좋아요한 사용자와 등록한 관리자는 응답에 내보내지 않는다.
      expect(result).not.toHaveProperty("likes");
      expect(result).not.toHaveProperty("authorId");
    });

    it("삭제되지 않은 상품은 deletedAt을 null로 리턴한다 (optional이 아닌 nullable)", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await findProduct(saved._id.toString());

      expect(result?.deletedAt).toBeNull();
    });

    it("신규 생성 상품은 images/minQuantity/maxQuantity를 지정한 값 그대로 리턴한다", async () => {
      const input = buildProductInput({
        images: ["https://example.com/a.jpg"],
        minQuantity: 3,
        maxQuantity: 10,
      });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await findProduct(saved._id.toString());

      expect(result?.images).toEqual(["https://example.com/a.jpg"]);
      expect(result?.minQuantity).toBe(3);
      expect(result?.maxQuantity).toBe(10);
    });

    it("minQuantity/maxQuantity를 생략하고 생성하면 mongoose default(1/0)가 저장된다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await findProduct(saved._id.toString());

      expect(result?.minQuantity).toBe(1);
      expect(result?.maxQuantity).toBe(0);
    });

    it("좋아요는 개수만 내보내고 사용자 목록은 내보내지 않는다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      const userId = new mongoose.Types.ObjectId().toString();
      await addProductLike(saved._id.toString(), userId);

      const result = await findProduct(saved._id.toString());

      expect(result).toHaveProperty("likesCount", 1);
      expect(result).not.toHaveProperty("likes");
    });
  });

  describe("삭제된 상품 관리자 변경", () => {
    const createDeletedProduct = async () => {
      await insertProduct(buildProductInput({ title: "휴지통 상품" }));
      const product = await ProductModel.findOne({ title: "휴지통 상품" })
        .lean()
        .orFail();
      await softDeleteProduct(product._id.toString());
      return product._id.toString();
    };

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition 복구를 $category로 거절하고 상품을 휴지통에 남긴다",
      async ({ role, code }) => {
        const productId = await createDeletedProduct();
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(restoreProduct(productId)).rejects.toMatchObject({
          code,
        });
        const stored = await ProductModel.findById(productId).lean().orFail();
        expect(stored.status).toBe("deleted");
        expect(stored.deletedAt).toBeInstanceOf(Date);
      },
    );

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition 영구 삭제를 $category로 거절하고 문서와 이미지를 남긴다",
      async ({ role, code }) => {
        const productId = await createDeletedProduct();
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(forceDeleteProduct(productId)).rejects.toMatchObject({
          code,
        });
        expect(await ProductModel.findById(productId).lean()).not.toBeNull();
        expect(deleteProductAsset).not.toHaveBeenCalled();
      },
    );

    it("관리자면 휴지통 상품을 복구한다", async () => {
      const productId = await createDeletedProduct();
      await signIn("ADMIN");

      await restoreProduct(productId);

      const stored = await ProductModel.findById(productId).lean().orFail();
      expect(stored.deletedAt).toBeNull();
    });

    it("관리자면 휴지통 상품을 영구 삭제한다", async () => {
      const productId = await createDeletedProduct();
      await signIn("ADMIN");

      await forceDeleteProduct(productId);

      expect(await ProductModel.findById(productId).lean()).toBeNull();
    });
  });

  describe("toggleProductLike", () => {
    it("좋아요가 없으면 사용자를 추가하고 likesCount를 1 늘린다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      const productId = saved._id.toString();
      const userId = await signIn("USER");

      await toggleProductLike(productId);

      const updated = await ProductModel.findById(productId).lean().orFail();
      expect(updated.likes.map(String)).toEqual([userId]);
      expect(updated.likesCount).toBe(1);
    });

    it("이미 좋아요면 사용자를 빼고 likesCount를 1 줄인다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      const productId = saved._id.toString();
      const userId = await signIn("USER");
      await addProductLike(productId, userId);

      await toggleProductLike(productId);

      const updated = await ProductModel.findById(productId).lean().orFail();
      expect(updated.likes).toHaveLength(0);
      expect(updated.likesCount).toBe(0);
    });

    // 두 요청은 겹치면 하나가 거절되고, 차례로 처리되면 둘 다 성공해 원래 상태로
    // 돌아온다. 어느 쪽이든 성공한 횟수만큼만 뒤집히고 개수가 목록과 같아야 한다.
    it.each([
      { condition: "좋아요가 없는", isLiked: false },
      { condition: "이미 좋아요한", isLiked: true },
    ])(
      "$condition 상품에 같은 사용자의 요청이 겹쳐도 성공한 횟수만큼만 바뀐다",
      async ({ isLiked }) => {
        await insertProduct(buildProductInput());
        const saved = await ProductModel.findOne().lean().orFail();
        const productId = saved._id.toString();
        const userId = await signIn("USER");
        if (isLiked) await addProductLike(productId, userId);

        const results = await Promise.allSettled([
          toggleProductLike(productId),
          toggleProductLike(productId),
        ]);

        const rejected = results.filter(({ status }) => status === "rejected");
        expect(rejected.length).toBeLessThan(2);
        expect(rejected).toMatchObject(
          rejected.map(() => ({ reason: { code: "NOT_FOUND" } })),
        );
        const isLikedAfter = rejected.length === 0 ? isLiked : !isLiked;
        const updated = await ProductModel.findById(productId).lean().orFail();
        expect(updated.likes.map(String)).toEqual(isLikedAfter ? [userId] : []);
        expect(updated.likesCount).toBe(isLikedAfter ? 1 : 0);
      },
    );

    it("세션이 없으면 UNAUTHENTICATED로 거절한다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(
        toggleProductLike("64b0000000000000000000ff"),
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it.each([
      { condition: "존재하지 않는 id", productId: "64b0000000000000000000ff" },
      { condition: "잘못된 형식의 id", productId: "not-a-valid-id" },
    ])("$condition면 NOT_FOUND로 거절한다", async ({ productId }) => {
      await signIn("USER");

      await expect(toggleProductLike(productId)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });
  });

  describe("findProductOrderTerms", () => {
    it("저장된 수량 범위·카테고리·서브카테고리·옵션과 할인을 적용한 가격을 리턴한다", async () => {
      const featureId = new mongoose.Types.ObjectId().toString();
      const input = buildProductInput({
        minQuantity: 2,
        maxQuantity: 5,
        price: 10000,
        discount: { discountType: "amount", value: 3000 },
        isPremium: true,
        featureIds: [featureId],
      });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await findProductOrderTerms(saved._id.toString());

      expect(result).toEqual({
        minQuantity: 2,
        maxQuantity: 5,
        productType: "digital",
        status: "active",
        category: "invitation",
        subCategory: "mobile-wedding-invitation",
        originalPrice: 10000,
        discountedPrice: 7000,
        featureIds: [featureId],
      });
    });

    it("존재하지 않는 id면 null을 리턴한다", async () => {
      const missingId = new mongoose.Types.ObjectId().toString();

      const result = await findProductOrderTerms(missingId);

      expect(result).toBeNull();
    });

    it("id 형식이 잘못되면 null을 리턴한다", async () => {
      const result = await findProductOrderTerms("not-a-valid-id");

      expect(result).toBeNull();
    });

    it("삭제된(deletedAt 존재) 상품이면 null을 리턴한다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      await softDeleteProduct(saved._id.toString());

      const result = await findProductOrderTerms(saved._id.toString());

      expect(result).toBeNull();
    });
  });

  describe("incrementProductViews", () => {
    it("views를 1 증가시킨다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      await incrementProductViews(saved._id.toString());

      const updated = await ProductModel.findById(saved._id).lean();
      expect(updated?.views).toBe(1);
    });

    it("여러 번 호출하면 그만큼 누적 증가한다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      await incrementProductViews(saved._id.toString());
      await incrementProductViews(saved._id.toString());
      await incrementProductViews(saved._id.toString());

      const updated = await ProductModel.findById(saved._id).lean();
      expect(updated?.views).toBe(3);
    });

    it.each([
      { condition: "존재하지 않는 id", productId: "64b0000000000000000000ff" },
      { condition: "잘못된 형식의 id", productId: "not-a-valid-id" },
    ])("$condition면 NOT_FOUND로 거절한다", async ({ productId }) => {
      await expect(incrementProductViews(productId)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });
  });

  describe("listAdminProducts", () => {
    const setCreatedAt = async (
      productId: mongoose.Types.ObjectId,
      createdAt: Date,
    ) => {
      await ProductModel.updateOne(
        { _id: productId },
        { $set: { createdAt } },
        { timestamps: false, overwriteImmutable: true },
      );
    };

    const createAndFetch = async (title: string) => {
      await insertProduct(buildProductInput({ title }));
      return ProductModel.findOne({ title }).lean().orFail();
    };

    beforeEach(async () => {
      await signIn("ADMIN");
    });

    it("세션이 없으면 UNAUTHENTICATED를 던진다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(listAdminProducts({})).rejects.toMatchObject({
        code: "UNAUTHENTICATED",
      });
    });

    it("관리자가 아니면 FORBIDDEN을 던진다", async () => {
      await signIn("USER");

      await expect(listAdminProducts({})).rejects.toMatchObject({
        code: "FORBIDDEN",
      });
    });

    describe("검색(q)", () => {
      // 기본 subCategory("mobile-wedding-invitation")는 라벨이 "모바일 청첩장"이고 key에도
      // "wedding"이 있어, 검색어가 우연히 그 라벨/key와 겹치면 title이 무관해도
      // 라벨 역조회로 함께 걸린다. 순수 title 매칭만 검증할 때는 그 충돌을 피하려고
      // 라벨/key와 안 겹치는 favor/candle로 고정해 만든다.
      const createTitled = async (title: string) => {
        await insertProduct(
          buildProductInput({
            title,
            category: "favor",
            subCategory: "candle",
          }),
        );
        return ProductModel.findOne({ title }).lean().orFail();
      };

      it("상품명 부분일치로 찾는다", async () => {
        await createTitled("Spring Wedding Card");
        await createTitled("가을 청첩장");

        const result = await listAdminProducts({ q: "Wedding" });

        expect(result.items.map((p) => p.title)).toEqual([
          "Spring Wedding Card",
        ]);
      });

      it("대소문자를 무시한다", async () => {
        await createTitled("Spring Wedding Card");

        const result = await listAdminProducts({ q: "WEDDING" });

        expect(result.items).toHaveLength(1);
      });

      it("정규식 특수문자를 글자 그대로 찾는다", async () => {
        await createAndFetch("a.b(c)");
        await createAndFetch("axbc");

        const result = await listAdminProducts({ q: "a.b(c)" });

        expect(result.items.map((p) => p.title)).toEqual(["a.b(c)"]);
      });

      it("카테고리 라벨로 검색한다 ('답례품' -> favor)", async () => {
        await insertProduct(
          buildProductInput({
            title: "무관한 제목1",
            category: "favor",
            subCategory: "candle",
            images: ["https://example.com/1.jpg"],
          }),
        );
        await createAndFetch("무관한 제목2");

        const result = await listAdminProducts({ q: "답례품" });

        expect(result.items.map((p) => p.title)).toEqual(["무관한 제목1"]);
      });

      it("서브카테고리 라벨로 검색한다 ('접수' -> reception-supplies)", async () => {
        await insertProduct(
          buildProductInput({
            title: "무관한 제목1",
            category: "ceremony",
            subCategory: "reception-supplies",
          }),
        );
        await insertProduct(
          buildProductInput({
            title: "무관한 제목2",
            subCategory: "mobile-wedding-invitation",
          }),
        );

        const result = await listAdminProducts({ q: "접수" });

        expect(result.items.map((p) => p.title)).toEqual(["무관한 제목1"]);
      });

      it("조건에 맞는 상품이 없으면 빈 배열을 리턴한다", async () => {
        await createAndFetch("봄맞이 청첩장");

        const result = await listAdminProducts({ q: "없는상품" });

        expect(result.items).toEqual([]);
      });

      it("검색어와 offset 페이지를 함께 적용한다", async () => {
        for (let i = 0; i < 3; i += 1) {
          const product = await createTitled(`청첩장${i}`);
          await setCreatedAt(product._id, new Date(2026, 0, i + 1));
        }
        await createTitled("무관한 카드");

        const first = await listAdminProducts({
          q: "청첩장",
          limit: 2,
          page: 1,
        });
        expect(first.items).toHaveLength(2);
        expect(first.total).toBe(3);

        const second = await listAdminProducts({
          q: "청첩장",
          limit: 2,
          page: 2,
        });

        expect(second.items).toHaveLength(1);
        expect(second.totalPages).toBe(2);
        expect(
          [...first.items, ...second.items].every((p) =>
            p.title.startsWith("청첩장"),
          ),
        ).toBe(true);
      });
    });

    it("createdAt 내림차순으로 기본 정렬한다", async () => {
      const older = await createAndFetch("older");
      const newer = await createAndFetch("newer");
      await setCreatedAt(older._id, new Date("2026-01-01T00:00:00.000Z"));
      await setCreatedAt(newer._id, new Date("2026-02-01T00:00:00.000Z"));

      const result = await listAdminProducts({});

      expect(result.items.map((p) => p.id)).toEqual([
        newer._id.toString(),
        older._id.toString(),
      ]);
    });

    it("같은 createdAt이면 _id 내림차순으로 tie-break한다", async () => {
      const sameCreatedAt = new Date("2026-08-01T00:00:00.000Z");
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const product = await createAndFetch(`상품${i}`);
        await setCreatedAt(product._id, sameCreatedAt);
        created.push(product._id.toString());
      }

      const result = await listAdminProducts({});

      expect(result.items.map((p) => p.id)).toEqual(
        [...created].sort().reverse(),
      );
    });

    it("offset 페이지가 total과 totalPages를 반환하고 행이 중복/누락되지 않는다", async () => {
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const product = await createAndFetch(`상품${i}`);
        await setCreatedAt(product._id, new Date(2026, 0, i + 1));
        created.push(product._id.toString());
      }

      const firstPage = await listAdminProducts({ limit: 2, page: 1 });
      expect(firstPage.items).toHaveLength(2);
      expect(firstPage).toMatchObject({
        total: 3,
        page: 1,
        limit: 2,
        totalPages: 2,
      });

      const secondPage = await listAdminProducts({ limit: 2, page: 2 });
      expect(secondPage.items).toHaveLength(1);
      expect(secondPage).toMatchObject({
        total: 3,
        page: 2,
        limit: 2,
        totalPages: 2,
      });

      const paged = [...firstPage.items, ...secondPage.items].map((p) => p.id);
      expect(new Set(paged).size).toBe(3);
      expect(paged.sort()).toEqual([...created].sort());
    });

    it("휴지통으로 옮긴 상품은 목록과 건수에서 제외한다", async () => {
      const active = await createAndFetch("정상상품");
      const deletedProduct = await createAndFetch("삭제될상품");
      await softDeleteProduct(deletedProduct._id.toString());

      const result = await listAdminProducts({});

      expect(result.items.map((p) => p.id)).toEqual([active._id.toString()]);
      expect(result.total).toBe(1);
    });

    it("status 필터로 특정 상태의 상품만 좁힌다", async () => {
      await insertProduct(
        buildProductInput({ title: "판매중", status: "active" }),
      );
      await insertProduct(
        buildProductInput({ title: "비활성", status: "inactive" }),
      );
      await insertProduct(
        buildProductInput({ title: "품절", status: "soldOut" }),
      );

      const result = await listAdminProducts({ status: "inactive" });

      expect(result.items.map((p) => p.title)).toEqual(["비활성"]);
    });

    it("status와 검색어를 함께 적용한다", async () => {
      await insertProduct(
        buildProductInput({
          title: "봄맞이 카드",
          status: "inactive",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "봄맞이 청첩장",
          status: "active",
        }),
      );

      const result = await listAdminProducts({
        q: "봄맞이",
        status: "inactive",
      });

      expect(result.items.map((p) => p.title)).toEqual(["봄맞이 카드"]);
    });

    it("빈 DB면 빈 offset 페이지를 리턴한다", async () => {
      const result = await listAdminProducts({});

      expect(result).toEqual({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });
    });

    it("범위를 벗어난 page는 빈 페이지와 전체 건수를 반환한다", async () => {
      await createAndFetch("상품");

      const result = await listAdminProducts({ page: 2 });

      expect(result.items).toEqual([]);
      expect(result).toMatchObject({ total: 1, page: 2, totalPages: 1 });
    });

    it("잘못된 limit(소수)은 VALIDATION을 던진다", async () => {
      await expect(listAdminProducts({ limit: 1.5 })).rejects.toMatchObject({
        code: "VALIDATION",
      });
    });

    it("행은 표에 필요한 필드만 담고 좋아요는 개수로만 반환한다", async () => {
      const product = await createAndFetch("특별한 청첩장");
      const likedBy = [
        new mongoose.Types.ObjectId("64b000000000000000000001"),
        new mongoose.Types.ObjectId("64b000000000000000000002"),
      ];
      await ProductModel.updateOne(
        { _id: product._id },
        {
          $set: {
            likes: likedBy,
            likesCount: 2,
            views: 7,
            salesCount: 3,
            priority: 5,
            isPremium: true,
            isFeatured: true,
            createdAt: new Date("2026-08-01T00:00:00.000Z"),
          },
        },
        { timestamps: false, overwriteImmutable: true },
      );

      const result = await listAdminProducts({});

      expect(result.items).toStrictEqual([
        {
          id: product._id.toString(),
          title: "특별한 청첩장",
          description: product.description,
          thumbnail: product.thumbnail,
          price: product.price,
          views: 7,
          likesCount: 2,
          salesCount: 3,
          priority: 5,
          category: product.category,
          subCategory: product.subCategory,
          isPremium: true,
          isFeatured: true,
          status: product.status,
          createdAt: "2026-08-01T00:00:00.000Z",
          deletedAt: null,
        },
      ]);
    });

    it.each([
      ["createdAt", new Date("2026-01-01"), new Date("2026-02-01")],
      ["title", "가 상품", "나 상품"],
      ["price", 1000, 2000],
      ["views", 1, 2],
      ["likesCount", 1, 2],
      ["salesCount", 1, 2],
      ["priority", 1, 2],
    ] as const)(
      "%s를 양방향 정렬하고 _id로 tie-break한다",
      async (sort, low, high) => {
        const first = await createAndFetch("첫 상품");
        const second = await createAndFetch("둘째 상품");
        await ProductModel.updateOne(
          { _id: first._id },
          { $set: { [sort]: low } },
          { timestamps: false, overwriteImmutable: true },
        );
        await ProductModel.updateOne(
          { _id: second._id },
          { $set: { [sort]: high } },
          { timestamps: false, overwriteImmutable: true },
        );

        const asc = await listAdminProducts({ sort, direction: "asc" });
        const desc = await listAdminProducts({ sort, direction: "desc" });

        expect(asc.items.map((item) => item.id)).toEqual([
          first._id.toString(),
          second._id.toString(),
        ]);
        expect(desc.items.map((item) => item.id)).toEqual([
          second._id.toString(),
          first._id.toString(),
        ]);
      },
    );
  });

  describe("listAdminDeletedProducts", () => {
    const createDeleted = async (title: string, deletedAt: Date) => {
      await insertProduct(buildProductInput({ title }));
      const product = await ProductModel.findOne({ title }).lean().orFail();
      await ProductModel.updateOne(
        { _id: product._id },
        { $set: { status: "deleted", deletedAt } },
      );
      return product;
    };

    beforeEach(async () => {
      await signIn("ADMIN");
    });

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)("$condition $category를 던진다", async ({ role, code }) => {
      if (role) await signIn(role);
      else vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(listAdminDeletedProducts({})).rejects.toMatchObject({
        code,
      });
    });

    it("휴지통으로 옮긴 상품만 목록과 건수에 담는다", async () => {
      await insertProduct(buildProductInput({ title: "판매 중 상품" }));
      const deletedProduct = await createDeleted(
        "삭제한 상품",
        new Date("2026-03-01T00:00:00.000Z"),
      );

      const result = await listAdminDeletedProducts({});

      expect(result.items.map((p) => p.id)).toEqual([
        deletedProduct._id.toString(),
      ]);
      expect(result.items[0]?.deletedAt).toBe("2026-03-01T00:00:00.000Z");
      expect(result).toMatchObject({ total: 1, page: 1, totalPages: 1 });
    });

    it("기본 정렬은 최근 삭제순이다", async () => {
      const older = await createDeleted(
        "먼저 삭제",
        new Date("2026-01-01T00:00:00.000Z"),
      );
      const newer = await createDeleted(
        "나중 삭제",
        new Date("2026-02-01T00:00:00.000Z"),
      );

      const result = await listAdminDeletedProducts({});

      expect(result.items.map((p) => p.id)).toEqual([
        newer._id.toString(),
        older._id.toString(),
      ]);
    });

    it("상품명과 카테고리 라벨로 검색한다", async () => {
      const deletedAt = new Date("2026-01-01T00:00:00.000Z");
      await createDeleted("봄맞이 카드", deletedAt);
      await createDeleted("겨울 카드", deletedAt);
      await insertProduct(
        buildProductInput({
          title: "삭제 안 한 봄맞이",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "삭제한 답례품",
          category: "favor",
          subCategory: "candle",
        }),
      );
      const favor = await ProductModel.findOne({ title: "삭제한 답례품" })
        .lean()
        .orFail();
      await softDeleteProduct(favor._id.toString());

      const byTitle = await listAdminDeletedProducts({ q: "봄맞이" });
      const byCategory = await listAdminDeletedProducts({ q: "답례품" });

      expect(byTitle.items.map((p) => p.title)).toEqual(["봄맞이 카드"]);
      expect(byCategory.items.map((p) => p.title)).toEqual(["삭제한 답례품"]);
    });

    it("상품명 오름차순으로 정렬하고 offset 페이지를 적용한다", async () => {
      const deletedAt = new Date("2026-01-01T00:00:00.000Z");
      await createDeleted("다 상품", deletedAt);
      await createDeleted("가 상품", deletedAt);
      await createDeleted("나 상품", deletedAt);

      const result = await listAdminDeletedProducts({
        sort: "title",
        direction: "asc",
        limit: 2,
        page: 2,
      });

      expect(result.items.map((p) => p.title)).toEqual(["다 상품"]);
      expect(result).toMatchObject({
        total: 3,
        page: 2,
        limit: 2,
        totalPages: 2,
      });
    });
  });

  describe("findAdminProduct", () => {
    const createAndFetch = async (title: string) => {
      await insertProduct(buildProductInput({ title }));
      return ProductModel.findOne({ title }).lean().orFail();
    };

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)("$condition $category를 던진다", async ({ role, code }) => {
      const product = await createAndFetch("수정할 상품");
      if (role) await signIn(role);
      else vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(
        findAdminProduct(product._id.toString()),
      ).rejects.toMatchObject({ code });
    });

    it("관리자면 수정 폼에 필요한 상품 값을 반환한다", async () => {
      const product = await createAndFetch("수정할 상품");
      await signIn("ADMIN");

      const result = await findAdminProduct(product._id.toString());

      expect(result).toMatchObject({
        id: product._id.toString(),
        title: "수정할 상품",
        images: product.images,
        discount: { discountType: product.discount.discountType },
      });
    });

    it("휴지통으로 옮긴 상품이나 없는 id면 null을 반환한다", async () => {
      const deletedProduct = await createAndFetch("삭제될 상품");
      await softDeleteProduct(deletedProduct._id.toString());
      await signIn("ADMIN");

      await expect(
        findAdminProduct(deletedProduct._id.toString()),
      ).resolves.toBeNull();
      await expect(
        findAdminProduct("64b0000000000000000000ff"),
      ).resolves.toBeNull();
    });
  });

  describe("listPublicProducts", () => {
    const setCreatedAt = async (
      productId: mongoose.Types.ObjectId,
      createdAt: Date,
    ) => {
      await ProductModel.updateOne(
        { _id: productId },
        { $set: { createdAt } },
        { timestamps: false, overwriteImmutable: true },
      );
    };

    const createAndFetch = async (
      title: string,
      overrides?: Parameters<typeof buildProductInput>[0],
    ) => {
      await insertProduct(buildProductInput({ title, ...overrides }));
      return ProductModel.findOne({ title }).lean().orFail();
    };

    it("active이면서 삭제되지 않은 상품만 반환하고 관리자 목록 상태 계약은 유지한다", async () => {
      await insertProduct(buildProductInput({ title: "공개상품" }));
      await insertProduct(
        buildProductInput({ title: "비활성상품", status: "inactive" }),
      );
      await insertProduct(
        buildProductInput({ title: "품절상품", status: "soldOut" }),
      );
      await insertProduct(buildProductInput({ title: "삭제상품" }));
      const deleted = await ProductModel.findOne({ title: "삭제상품" })
        .lean()
        .orFail();
      await softDeleteProduct(deleted._id.toString());

      const publicPage = await listPublicProducts({});
      await signIn("ADMIN");
      const adminProducts = (await listAdminProducts({})).items;

      expect(publicPage.items.map((product) => product.title)).toEqual([
        "공개상품",
      ]);
      expect(publicPage.nextCursor).toBeNull();
      expect(adminProducts.map((product) => product.status).sort()).toEqual([
        "active",
        "inactive",
        "soldOut",
      ]);
    });

    it("category를 지정하면 해당 카테고리 공개 상품만 반환한다", async () => {
      await insertProduct(buildProductInput({ title: "초대장" }));
      await insertProduct(
        buildProductInput({
          title: "캔들",
          category: "favor",
          subCategory: "candle",
        }),
      );

      const result = await listPublicProducts({ category: "favor" });
      const noMatch = await listPublicProducts({
        category: "nonexistent",
      });

      expect(result.items.map((product) => product.title)).toEqual(["캔들"]);
      expect(noMatch.items).toEqual([]);
    });

    it("subCategory를 지정하면 같은 카테고리 안에서도 해당 subCategory 상품만 반환한다", async () => {
      await insertProduct(
        buildProductInput({
          title: "캔들",
          category: "favor",
          subCategory: "candle",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "비누",
          category: "favor",
          subCategory: "soap",
        }),
      );

      const result = await listPublicProducts({
        category: "favor",
        subCategory: "candle",
      });

      expect(result.items.map((product) => product.title)).toEqual(["캔들"]);
    });

    it("limit보다 상품이 많으면 nextCursor를 반환하고, 그 cursor로 다음 페이지를 중복·누락 없이 이어서 조회한다", async () => {
      const created = [];
      for (let i = 0; i < 5; i += 1) {
        const product = await createAndFetch(`상품${i}`);
        await setCreatedAt(product._id, new Date(2026, 0, i + 1));
        created.push(product._id.toString());
      }

      const firstPage = await listPublicProducts({
        category: INVITATION_CATEGORY,
        limit: 2,
      });
      expect(firstPage.items).toHaveLength(2);
      assert.exists(firstPage.nextCursor);

      const secondPage = await listPublicProducts({
        category: INVITATION_CATEGORY,
        limit: 2,
        cursor: firstPage.nextCursor,
      });
      expect(secondPage.items).toHaveLength(2);
      assert.exists(secondPage.nextCursor);

      const thirdPage = await listPublicProducts({
        category: INVITATION_CATEGORY,
        limit: 2,
        cursor: secondPage.nextCursor,
      });
      expect(thirdPage.items).toHaveLength(1);
      expect(thirdPage.nextCursor).toBeNull();

      const allIds = [
        ...firstPage.items,
        ...secondPage.items,
        ...thirdPage.items,
      ].map((product) => product.id);
      expect(new Set(allIds).size).toBe(5);
      expect(allIds.sort()).toEqual([...created].sort());
    });

    it("isFeatured/priority/createdAt이 모두 같아도 _id로 tie-break해 페이지 경계에서 중복·누락 없이 이어진다", async () => {
      const sameCreatedAt = new Date("2026-08-01T00:00:00.000Z");
      const created = [];
      for (let i = 0; i < 3; i += 1) {
        const product = await createAndFetch(`상품${i}`, {
          isFeatured: true,
          priority: 5,
        });
        await setCreatedAt(product._id, sameCreatedAt);
        created.push(product._id.toString());
      }

      const firstPage = await listPublicProducts({
        category: INVITATION_CATEGORY,
        limit: 2,
      });
      assert.exists(firstPage.nextCursor);
      const secondPage = await listPublicProducts({
        category: INVITATION_CATEGORY,
        limit: 2,
        cursor: firstPage.nextCursor,
      });

      expect(firstPage.items.map((p) => p.id)).toEqual(
        [...created].sort().reverse().slice(0, 2),
      );
      expect(secondPage.items.map((p) => p.id)).toEqual(
        [...created].sort().reverse().slice(2),
      );
      expect(secondPage.nextCursor).toBeNull();
    });

    it("isFeatured가 다르면 priority/createdAt이 낮아도 isFeatured=true가 항상 먼저이고, 페이지 경계를 넘어도 순서가 흔들리지 않는다", async () => {
      const featuredA = await createAndFetch("추천A", {
        isFeatured: true,
        priority: 1,
      });
      const featuredB = await createAndFetch("추천B", {
        isFeatured: true,
        priority: 1,
      });
      const notFeatured = await createAndFetch("일반", {
        isFeatured: false,
        priority: 99,
      });
      await setCreatedAt(featuredA._id, new Date("2026-01-01T00:00:00.000Z"));
      await setCreatedAt(featuredB._id, new Date("2026-01-02T00:00:00.000Z"));
      await setCreatedAt(notFeatured._id, new Date("2026-01-03T00:00:00.000Z"));

      const firstPage = await listPublicProducts({
        category: INVITATION_CATEGORY,
        limit: 2,
      });
      assert.exists(firstPage.nextCursor);
      const secondPage = await listPublicProducts({
        category: INVITATION_CATEGORY,
        limit: 2,
        cursor: firstPage.nextCursor,
      });

      expect(firstPage.items.map((p) => p.title)).toEqual(["추천B", "추천A"]);
      expect(secondPage.items.map((p) => p.title)).toEqual(["일반"]);
      expect(secondPage.nextCursor).toBeNull();
    });

    it("isFeatured/priority 우선순위 정렬을 유지한다", async () => {
      await insertProduct(
        buildProductInput({
          title: "일반-낮은우선순위",
          isFeatured: false,
          priority: 0,
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "추천-낮은우선순위",
          isFeatured: true,
          priority: 0,
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "추천-높은우선순위",
          isFeatured: true,
          priority: 10,
        }),
      );

      const page = await listPublicProducts({
        category: INVITATION_CATEGORY,
      });

      expect(page.items.map((p) => p.title)).toEqual([
        "추천-높은우선순위",
        "추천-낮은우선순위",
        "일반-낮은우선순위",
      ]);
    });

    it("잘못된 형식의 cursor는 VALIDATION 에러를 던진다", async () => {
      await expect(
        listPublicProducts({ cursor: "invalid-cursor" }),
      ).rejects.toMatchObject({ code: "VALIDATION" });
    });
  });

  describe("listAvailableSubCategories", () => {
    it("공개 상품의 유효 pair만 중복 없이 코드 정의 순서로 반환한다", async () => {
      await insertProduct(
        buildProductInput({
          title: "순서상마지막",
          category: "ceremony",
          subCategory: "program-book",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "쿠키",
          category: "favor",
          subCategory: "cookie",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "비누",
          category: "favor",
          subCategory: "soap",
        }),
      );
      await insertProduct(buildProductInput({ title: "청첩장1" }));
      await insertProduct(buildProductInput({ title: "청첩장2" }));
      await insertProduct(
        buildProductInput({
          title: "비활성캔들",
          category: "favor",
          subCategory: "candle",
          status: "inactive",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "품절디퓨저",
          category: "favor",
          subCategory: "diffuser",
          status: "soldOut",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "삭제마그넷",
          category: "favor",
          subCategory: "magnet",
        }),
      );
      const deleted = await ProductModel.findOne({
        title: "삭제마그넷",
      })
        .lean()
        .orFail();
      await softDeleteProduct(deleted._id.toString());
      await ProductModel.collection.insertMany([
        {
          category: "favor",
          subCategory: "mobile-wedding-invitation",
          status: "active",
          deletedAt: null,
        },
        {
          category: "legacy-category",
          subCategory: "legacy-sub-category",
          status: "active",
          deletedAt: null,
        },
      ] as never[]);

      const result = await listAvailableSubCategories();

      expect(result).toEqual([
        {
          category: INVITATION_CATEGORY,
          subCategory: "mobile-wedding-invitation",
        },
        { category: "favor", subCategory: "soap" },
        { category: "favor", subCategory: "cookie" },
        { category: "ceremony", subCategory: "program-book" },
      ]);
    });

    it("category를 지정하면 해당 카테고리의 pair만 반환한다", async () => {
      await insertProduct(buildProductInput({ title: "청첩장" }));
      await insertProduct(
        buildProductInput({
          title: "비누",
          category: "favor",
          subCategory: "soap",
        }),
      );

      const result = await listAvailableSubCategories("favor");

      expect(result).toEqual([{ category: "favor", subCategory: "soap" }]);
    });
  });

  describe("listPopularProducts", () => {
    // 좋아요 N개를 만들기 위해 서로 다른 userId N명으로 각각 1회씩 toggle한다
    // (좋아요는 사용자마다 한 번만 셀 수 있다).
    const likeNTimes = async (productId: string, n: number) => {
      for (let i = 0; i < n; i++) {
        await addProductLike(
          productId,
          new mongoose.Types.ObjectId().toString(),
        );
      }
    };

    it("좋아요 수 내림차순으로 정렬하고, 동점은 isFeatured가 앞선다 (0개/soft-deleted/likes필드없음 제외)", async () => {
      await insertProduct(buildProductInput({ title: "A-3좋아요" }));
      await insertProduct(
        buildProductInput({ title: "B-2좋아요-일반", isFeatured: false }),
      );
      await insertProduct(
        buildProductInput({ title: "C-2좋아요-featured", isFeatured: true }),
      );
      await insertProduct(buildProductInput({ title: "D-1좋아요" }));
      await insertProduct(buildProductInput({ title: "E-0좋아요" }));

      const a = await ProductModel.findOne({ title: "A-3좋아요" })
        .lean()
        .orFail();
      const b = await ProductModel.findOne({ title: "B-2좋아요-일반" })
        .lean()
        .orFail();
      const c = await ProductModel.findOne({
        title: "C-2좋아요-featured",
      })
        .lean()
        .orFail();
      const d = await ProductModel.findOne({ title: "D-1좋아요" })
        .lean()
        .orFail();
      await likeNTimes(a._id.toString(), 3);
      await likeNTimes(b._id.toString(), 2);
      await likeNTimes(c._id.toString(), 2);
      await likeNTimes(d._id.toString(), 1);
      // E는 좋아요 0개(제외 대상) — 아무것도 하지 않는다.

      // soft-deleted: 좋아요가 많아도(5개) 제외돼야 한다.
      await insertProduct(buildProductInput({ title: "F-삭제됨" }));
      const f = await ProductModel.findOne({ title: "F-삭제됨" })
        .lean()
        .orFail();
      await likeNTimes(f._id.toString(), 5);
      await softDeleteProduct(f._id.toString());

      // likes 필드 자체가 없는 레거시 문서 — mongoose 경로를 우회해 직접 삽입한다.
      await ProductModel.collection.insertOne({
        authorId: "legacy",
        title: "G-likes필드없음",
        description: "레거시 문서",
        thumbnail: "https://example.com/legacy.jpg",
        price: 1000,
        category: INVITATION_CATEGORY,
        subCategory: "mobile-wedding-invitation",
        isPremium: false,
        isFeatured: false,
        priority: 0,
        views: 0,
        salesCount: 0,
        discount: { discountType: "rate", value: 0 },
        status: "active",
        featureIds: [],
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await listPopularProducts();

      expect(result.map((p) => p.title)).toEqual([
        "A-3좋아요",
        "C-2좋아요-featured",
        "B-2좋아요-일반",
        "D-1좋아요",
      ]);
    });

    it("limit을 넘겨주면 그 개수만큼만 리턴한다", async () => {
      await insertProduct(buildProductInput({ title: "1" }));
      await insertProduct(buildProductInput({ title: "2" }));
      await insertProduct(buildProductInput({ title: "3" }));
      const p1 = await ProductModel.findOne({ title: "1" }).lean().orFail();
      const p2 = await ProductModel.findOne({ title: "2" }).lean().orFail();
      const p3 = await ProductModel.findOne({ title: "3" }).lean().orFail();
      await likeNTimes(p1._id.toString(), 3);
      await likeNTimes(p2._id.toString(), 2);
      await likeNTimes(p3._id.toString(), 1);

      const result = await listPopularProducts(2);

      expect(result).toHaveLength(2);
      expect(result.map((p) => p.title)).toEqual(["1", "2"]);
    });

    it("좋아요가 있어도 inactive와 soldOut 상품은 제외한다", async () => {
      await insertProduct(
        buildProductInput({ title: "비활성인기", status: "inactive" }),
      );
      await insertProduct(
        buildProductInput({ title: "품절인기", status: "soldOut" }),
      );
      const inactive = await ProductModel.findOne({
        title: "비활성인기",
      })
        .lean()
        .orFail();
      const soldOut = await ProductModel.findOne({ title: "품절인기" })
        .lean()
        .orFail();
      await likeNTimes(inactive._id.toString(), 2);
      await likeNTimes(soldOut._id.toString(), 1);

      expect(await listPopularProducts()).toEqual([]);
    });

    it("좋아요 1개 이상인 상품이 없으면 빈 배열을 리턴한다 (throw 아님)", async () => {
      await insertProduct(buildProductInput({ title: "좋아요없음" }));

      const result = await listPopularProducts();

      expect(result).toEqual([]);
    });

    it("limit이 0 이하여도 에러 없이 클램프되어 최소 1개는 조회를 시도한다", async () => {
      await insertProduct(buildProductInput({ title: "클램프테스트" }));
      const p = await ProductModel.findOne({ title: "클램프테스트" })
        .lean()
        .orFail();
      await likeNTimes(p._id.toString(), 1);

      await expect(listPopularProducts(0)).resolves.toHaveLength(1);
      await expect(listPopularProducts(-5)).resolves.toHaveLength(1);
    });

    it("개수를 넘기지 않으면 좋아요가 많은 7개만 리턴한다", async () => {
      for (let i = 1; i <= 8; i++) {
        await insertProduct(buildProductInput({ title: `인기 ${i}` }));
        const product = await ProductModel.findOne({ title: `인기 ${i}` })
          .lean()
          .orFail();
        await likeNTimes(product._id.toString(), i);
      }

      const result = await listPopularProducts();

      expect(result.map((p) => p.title)).toEqual([
        "인기 8",
        "인기 7",
        "인기 6",
        "인기 5",
        "인기 4",
        "인기 3",
        "인기 2",
      ]);
    });

    it("상품 카드에 필요한 값만 내보낸다", async () => {
      await insertProduct(
        buildProductInput({
          title: "카드값확인",
          price: 10000,
          discount: { discountType: "rate", value: 0.1 },
          isFeatured: true,
        }),
      );
      const p = await ProductModel.findOne({ title: "카드값확인" })
        .lean()
        .orFail();
      await likeNTimes(p._id.toString(), 1);

      const result = await listPopularProducts();

      expect(result).toEqual([
        {
          id: p._id.toString(),
          title: "카드값확인",
          thumbnail: "https://example.com/thumbnail.jpg",
          category: "invitation",
          subCategoryLabel: "모바일 청첩장",
          isPremium: false,
          isFeatured: true,
          likeCount: 1,
          originalPriceLabel: "10,000원",
          priceLabel: "9,000원",
          discountLabel: "10% OFF",
        },
      ]);
    });
  });

  describe("listNewProducts", () => {
    // createdAt은 모델에서 바꿀 수 없어 컬렉션에서 직접 고정한다.
    const insertProductCreatedAt = async (
      createdAt: string,
      overrides: Parameters<typeof buildProductInput>[0],
    ) => {
      const input = buildProductInput(overrides);
      await insertProduct(input);
      await ProductModel.collection.updateOne(
        { title: input.title },
        { $set: { createdAt: new Date(createdAt) } },
      );
    };

    it("좋아요나 추천과 관계없이 최근에 등록한 상품부터 리턴한다", async () => {
      await insertProductCreatedAt("2026-01-02T00:00:00.000Z", {
        title: "둘째",
      });
      await insertProductCreatedAt("2026-01-01T00:00:00.000Z", {
        title: "첫째-추천",
        isFeatured: true,
        priority: 100,
      });
      await insertProductCreatedAt("2026-01-03T00:00:00.000Z", {
        title: "셋째",
      });

      const result = await listNewProducts();

      expect(result.map((p) => p.title)).toEqual(["셋째", "둘째", "첫째-추천"]);
    });

    it("개수를 넘기지 않으면 최근 7개만 리턴한다", async () => {
      for (let i = 1; i <= 8; i++) {
        await insertProductCreatedAt(`2026-01-0${i}T00:00:00.000Z`, {
          title: `신상품 ${i}`,
        });
      }

      const result = await listNewProducts();

      expect(result.map((p) => p.title)).toEqual([
        "신상품 8",
        "신상품 7",
        "신상품 6",
        "신상품 5",
        "신상품 4",
        "신상품 3",
        "신상품 2",
      ]);
    });

    it("inactive, soldOut, 삭제한 상품은 제외한다", async () => {
      await insertProduct(
        buildProductInput({ title: "비활성", status: "inactive" }),
      );
      await insertProduct(
        buildProductInput({ title: "품절", status: "soldOut" }),
      );
      await insertProduct(buildProductInput({ title: "삭제됨" }));
      const deleted = await ProductModel.findOne({ title: "삭제됨" })
        .lean()
        .orFail();
      await softDeleteProduct(deleted._id.toString());

      expect(await listNewProducts()).toEqual([]);
    });
  });

  describe("updateProduct", () => {
    beforeEach(async () => {
      await signIn("ADMIN");
    });

    it("정상 업데이트하면 갱신된 상품을 돌려준다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await updateProduct(
        saved._id.toString(),
        buildProductInput({ title: "수정된 제목" }),
      );

      expect(result.title).toBe("수정된 제목");
    });

    it.each([
      { condition: "존재하지 않는 id", productId: "64b0000000000000000000ff" },
      { condition: "잘못된 형식의 id", productId: "not-a-valid-id" },
    ])("$condition면 NOT_FOUND로 거절한다", async ({ productId }) => {
      await expect(
        updateProduct(productId, buildProductInput()),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });

    it("isPremium과 featureIds를 같이 보내면 featureIds를 ObjectId로 변환해 저장한다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await updateProduct(
        saved._id.toString(),
        buildProductInput({
          isPremium: true,
          featureIds: ["64b0000000000000000000f1"],
        }),
      );

      expect(result.featureIds).toEqual(["64b0000000000000000000f1"]);
    });

    it("일반 상품으로 바꾸면 연결된 프리미엄 기능을 비운다", async () => {
      await insertProduct(
        buildProductInput({
          isPremium: true,
          featureIds: ["64b0000000000000000000f1"],
        }),
      );
      const saved = await ProductModel.findOne().lean().orFail();

      const result = await updateProduct(
        saved._id.toString(),
        buildProductInput({ isPremium: false }),
      );

      expect(result.featureIds).toEqual([]);
    });

    it("카테고리에 맞는 subCategory로 바꾼다", async () => {
      const input = buildProductInput({
        category: "favor",
        subCategory: "candle",
      });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await updateProduct(
        saved._id.toString(),
        buildProductInput({ category: "favor", subCategory: "soap" }),
      );

      expect(result.subCategory).toBe("soap");
    });

    it("카테고리에 맞지 않는 subCategory면 INTERNAL로 거절한다 (runValidators)", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      await expect(
        updateProduct(
          saved._id.toString(),
          buildProductInput({ subCategory: "store" }),
        ),
      ).rejects.toMatchObject({ code: "INTERNAL" });
    });

    it("실물 상품의 카테고리를 바꿔도 상품 종류는 그대로다", async () => {
      const input = buildProductInput({
        category: "favor",
        subCategory: "candle",
      });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await updateProduct(
        saved._id.toString(),
        buildProductInput({
          category: "ceremony",
          subCategory: "document-case",
        }),
      );

      expect(result.category).toBe("ceremony");
      expect(result.productType).toBe("physical");
    });

    it("실물 상품을 모바일 청첩장으로 바꾸면 거절하고 상품을 바꾸지 않는다", async () => {
      await insertProduct(
        buildProductInput({ category: "favor", subCategory: "candle" }),
      );
      const saved = await ProductModel.findOne().lean().orFail();

      await expect(
        updateProduct(saved._id.toString(), buildProductInput()),
      ).rejects.toMatchObject({ code: "VALIDATION" });

      const stored = await ProductModel.findById(saved._id).lean().orFail();
      expect(stored.category).toBe("favor");
      expect(stored.productType).toBe("physical");
    });

    it("디지털 상품은 다른 서브카테고리로 옮겨도 digital이고 테마를 바꾸지 않는다", async () => {
      await insertProduct(buildProductInput());
      const saved = await ProductModel.findOne().lean().orFail();

      const result = await updateProduct(
        saved._id.toString(),
        buildProductInput({
          category: "ceremony",
          subCategory: "program-book",
          productType: "digital",
          theme: "blossom",
        }),
      );

      expect(result.subCategory).toBe("program-book");
      expect(result.productType).toBe("digital");
      expect(result.theme).toBe("default");
    });

    it.each([
      { from: "physical", forged: "digital" },
      { from: "digital", forged: "physical" },
    ] as const)(
      "$from 상품의 수정 요청에 $forged 종류를 섞어도 종류는 바뀌지 않는다",
      async ({ from, forged }) => {
        const input = {
          category: "ceremony",
          subCategory: "program-book",
        } as const;
        await insertProduct(buildProductInput({ ...input, productType: from }));
        const saved = await ProductModel.findOne().lean().orFail();

        await updateProduct(
          saved._id.toString(),
          buildProductInput({ ...input, productType: forged }),
        );

        const stored = await ProductModel.findById(saved._id).lean().orFail();
        expect(stored.productType).toBe(from);
      },
    );

    it("모바일 초대장 상품의 previewUrl을 갱신한다 (discriminator 모델 경유)", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      const result = await updateProduct(
        saved._id.toString(),
        buildProductInput({
          previewUrl: "https://example.com/updated-preview.jpg",
        }),
      );

      expect(result.previewUrl).toBe("https://example.com/updated-preview.jpg");
    });

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition $category로 거절하고 상품을 바꾸지 않는다",
      async ({ role, code }) => {
        await insertProduct(buildProductInput());
        const saved = await ProductModel.findOne().lean().orFail();
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(
          updateProduct(
            saved._id.toString(),
            buildProductInput({ title: "변경" }),
          ),
        ).rejects.toMatchObject({
          code,
        });
        const stored = await ProductModel.findById(saved._id).lean().orFail();
        expect(stored.title).toBe(saved.title);
      },
    );
  });

  describe("updateProductStatus", () => {
    it("관리자면 상품 상태를 바꾸고 갱신된 상품을 돌려준다", async () => {
      await insertProduct(buildProductInput());
      const saved = await ProductModel.findOne().lean().orFail();
      await signIn("ADMIN");

      const result = await updateProductStatus(
        saved._id.toString(),
        "inactive",
      );

      expect(result.status).toBe("inactive");
    });

    it("상태를 바꿔도 연결된 프리미엄 기능을 유지한다", async () => {
      const featureId = "64b0000000000000000000f1";
      await insertProduct(
        buildProductInput({ isPremium: true, featureIds: [featureId] }),
      );
      const saved = await ProductModel.findOne().lean().orFail();
      await signIn("ADMIN");

      const result = await updateProductStatus(
        saved._id.toString(),
        "inactive",
      );

      expect(result.featureIds).toEqual([featureId]);
      const stored = await ProductModel.findById(saved._id).lean().orFail();
      expect(stored.featureIds?.map(String)).toEqual([featureId]);
    });

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition $category로 거절하고 상품을 바꾸지 않는다",
      async ({ role, code }) => {
        await insertProduct(buildProductInput());
        const saved = await ProductModel.findOne().lean().orFail();
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(
          updateProductStatus(saved._id.toString(), "inactive"),
        ).rejects.toMatchObject({
          code,
        });
        const stored = await ProductModel.findById(saved._id).lean().orFail();
        expect(stored.status).toBe("active");
      },
    );
  });

  describe("deleteProduct", () => {
    it("상품을 소프트 삭제한다", async () => {
      const input = buildProductInput();
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      await signIn("ADMIN");

      await deleteProduct(saved._id.toString());

      const deleted = await ProductModel.findById(saved._id).lean();
      expect(deleted?.status).toBe("deleted");
      expect(deleted?.deletedAt).toBeInstanceOf(Date);
    });

    it.each([
      { condition: "존재하지 않는 id", productId: "64b0000000000000000000ff" },
      { condition: "잘못된 형식의 id", productId: "not-a-valid-id" },
    ])("$condition면 NOT_FOUND로 거절한다", async ({ productId }) => {
      await signIn("ADMIN");

      await expect(deleteProduct(productId)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });

    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition $category로 거절하고 상품을 남긴다",
      async ({ role, code }) => {
        await insertProduct(buildProductInput());
        const saved = await ProductModel.findOne().lean().orFail();
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(deleteProduct(saved._id.toString())).rejects.toMatchObject(
          {
            code,
          },
        );
        const stored = await ProductModel.findById(saved._id).lean().orFail();
        expect(stored.deletedAt).toBeNull();
      },
    );
  });

  describe("restoreProduct", () => {
    beforeEach(async () => {
      await signIn("ADMIN");
    });

    it("삭제된 상품을 복구하면 status를 active로, deletedAt을 null로 되돌린다", async () => {
      const input = buildProductInput({
        title: "복구될상품",
        status: "soldOut",
      });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      await softDeleteProduct(saved._id.toString());

      await restoreProduct(saved._id.toString());

      const restored = await ProductModel.findById(saved._id).lean();
      expect(restored?.status).toBe("active");
      expect(restored?.deletedAt).toBeNull();
    });

    it("삭제되지 않은(deletedAt이 null인) 상품이면 NOT_FOUND로 거절한다", async () => {
      const input = buildProductInput({ title: "정상상품" });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      await expect(restoreProduct(saved._id.toString())).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });

    it.each([
      { condition: "존재하지 않는 id", productId: "64b0000000000000000000ff" },
      { condition: "잘못된 형식의 id", productId: "not-a-valid-id" },
    ])("$condition면 NOT_FOUND로 거절한다", async ({ productId }) => {
      await expect(restoreProduct(productId)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });
  });

  describe("forceDeleteProduct", () => {
    beforeEach(async () => {
      await signIn("ADMIN");
    });

    it("소프트 삭제된 상품을 영구 삭제하면 문서를 지우고 Cloudinary 이미지를 정리한다", async () => {
      const input = buildProductInput({
        title: "영구삭제될상품",
        thumbnail:
          "https://res.cloudinary.com/demo/image/upload/v1690000000/products/thumbnails/thumb1.jpg",
        images: [
          "https://res.cloudinary.com/demo/image/upload/v1690000000/products/images/img1.jpg",
        ],
      });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      await softDeleteProduct(saved._id.toString());

      await forceDeleteProduct(saved._id.toString());
      expect(await ProductModel.findById(saved._id).lean()).toBeNull();
      expect(deleteProductAsset).toHaveBeenCalledWith(
        "products/thumbnails/thumb1",
      );
      expect(deleteProductAsset).toHaveBeenCalledWith("products/images/img1");
    });

    it("삭제되지 않은(deletedAt이 null인) 상품이면 NOT_FOUND로 거절하고 문서/이미지를 건드리지 않는다", async () => {
      const input = buildProductInput({ title: "정상상품" });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();

      await expect(
        forceDeleteProduct(saved._id.toString()),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(await ProductModel.findById(saved._id).lean()).not.toBeNull();
      expect(deleteProductAsset).not.toHaveBeenCalled();
    });

    it.each([
      { condition: "존재하지 않는 id", productId: "64b0000000000000000000ff" },
      { condition: "잘못된 형식의 id", productId: "not-a-valid-id" },
    ])("$condition면 NOT_FOUND로 거절한다", async ({ productId }) => {
      await expect(forceDeleteProduct(productId)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    });

    it("Cloudinary 정리가 실패하면 AppError로 전파하고 문서를 지우지 않는다", async () => {
      const input = buildProductInput({
        title: "정리실패상품",
        thumbnail:
          "https://res.cloudinary.com/demo/image/upload/v1690000000/products/thumbnails/broken.jpg",
      });
      await insertProduct(input);
      const saved = await ProductModel.findOne({ title: input.title })
        .lean()
        .orFail();
      await softDeleteProduct(saved._id.toString());
      deleteProductAsset.mockRejectedValue(
        new AppError("EXTERNAL_SERVICE", "이미지 정리에 실패했습니다."),
      );

      await expect(
        forceDeleteProduct(saved._id.toString()),
      ).rejects.toMatchObject({ code: "EXTERNAL_SERVICE" });
      expect(await ProductModel.findById(saved._id).lean()).not.toBeNull();
    });
  });

  describe("searchProducts", () => {
    it("q가 undefined면 DB를 치지 않고 빈 배열을 리턴한다", async () => {
      await insertProduct(buildProductInput({ title: "봄맞이 청첩장" }));

      const result = await searchProducts(undefined);

      expect(result).toEqual([]);
    });

    it("q가 공백뿐이면 빈 배열을 리턴한다", async () => {
      await insertProduct(buildProductInput({ title: "봄맞이 청첩장" }));

      const result = await searchProducts("   ");

      expect(result).toEqual([]);
    });

    it("title에 부분일치(대소문자 무시)하는 상품을 리턴한다", async () => {
      await insertProduct(
        buildProductInput({
          title: "Spring Wedding Card",
          category: "favor",
          subCategory: "candle",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "가을 청첩장",
          category: "favor",
          subCategory: "candle",
        }),
      );

      const result = await searchProducts("wedding");

      expect(result).toMatchObject([{ title: "Spring Wedding Card" }]);
    });

    it("regex 메타문자가 포함된 검색어도 리터럴로 취급해 에러 없이 처리한다", async () => {
      await insertProduct(buildProductInput({ title: "a.b(c)" }));
      await insertProduct(buildProductInput({ title: "axbc" }));

      const result = await searchProducts("a.b(c)");

      expect(result).toMatchObject([{ title: "a.b(c)" }]);
    });

    it("카테고리 라벨 부분일치로 역조회해 매칭한다 ('초대' -> '초대장' -> invitation)", async () => {
      await insertProduct(
        buildProductInput({
          title: "무관한 제목",
          category: INVITATION_CATEGORY,
        }),
      );

      const result = await searchProducts("초대");

      expect(result).toHaveLength(1);
    });

    it("서브카테고리 라벨 부분일치로 역조회해 매칭한다 ('접수' -> '접수대 용품' -> reception-supplies)", async () => {
      await insertProduct(
        buildProductInput({
          title: "무관한 제목1",
          category: "ceremony",
          subCategory: "reception-supplies",
        }),
      );
      await insertProduct(
        buildProductInput({
          title: "무관한 제목2",
          subCategory: "mobile-wedding-invitation",
        }),
      );

      const result = await searchProducts("접수");

      expect(result).toMatchObject([{ subCategory: "reception-supplies" }]);
    });

    it("검색어 1글자는 title regex만 적용하고 라벨 역조회는 건너뛴다", async () => {
      await insertProduct(
        // title에 "장"이 없어야 한다 — 기존 "가을맞이 청첩장"은 title에도 "장"이 있어 교체 필수
        buildProductInput({
          title: "가을맞이 카드",
          subCategory: "mobile-wedding-invitation",
        }),
      );

      const result = await searchProducts("장");

      // "장"은 SUB_CATEGORY_LABELS["mobile-wedding-invitation"] === "모바일 청첩장"과 PRODUCT_CATEGORY_LABELS.invitation === "초대장"에
      // 모두 포함되지만, 2글자 미만이라 라벨 역조회가 스킵된다.
      // title("가을맞이 카드")에도 "장"이 없으므로 빈 배열이어야 한다.
      expect(result).toEqual([]);
    });

    it("어떤 라벨과도 안 겹치는 검색어는 title 조건만으로 정상 조회된다 (에러 아님)", async () => {
      await insertProduct(buildProductInput({ title: "웨딩드레스 특가" }));

      const result = await searchProducts("웨딩드레스");

      expect(result).toHaveLength(1);
    });

    it("삭제된 상품(deletedAt 존재)은 결과에서 제외한다", async () => {
      await insertProduct(buildProductInput({ title: "청첩장 매칭 대상" }));
      const saved = await ProductModel.findOne({
        title: "청첩장 매칭 대상",
      })
        .lean()
        .orFail();
      await softDeleteProduct(saved._id.toString());

      const result = await searchProducts("청첩장");

      expect(result).toEqual([]);
    });

    it("inactive와 soldOut 상품은 결과에서 제외한다", async () => {
      await insertProduct(
        buildProductInput({ title: "비활성 청첩장", status: "inactive" }),
      );
      await insertProduct(
        buildProductInput({ title: "품절 청첩장", status: "soldOut" }),
      );

      expect(await searchProducts("청첩장")).toEqual([]);
    });

    it("매칭되는 상품이 없으면 빈 배열을 리턴한다 (에러 아님)", async () => {
      await insertProduct(buildProductInput({ title: "봄맞이 청첩장" }));

      const result = await searchProducts("전혀다른검색어XYZ");

      expect(result).toEqual([]);
    });

    it("userId를 넘기면 좋아요 여부(isLiked)를 반영한다", async () => {
      await insertProduct(buildProductInput({ title: "좋아요 테스트 청첩장" }));
      const saved = await ProductModel.findOne({
        title: "좋아요 테스트 청첩장",
      })
        .lean()
        .orFail();
      const userId = new mongoose.Types.ObjectId().toString();
      await addProductLike(saved._id.toString(), userId);

      const result = await searchProducts("청첩장", userId);

      expect(result).toMatchObject([{ isLiked: true }]);
    });
  });
});

const createBindableProduct = async (
  title: string,
  overrides?: Parameters<typeof buildProductInput>[0],
) => {
  await insertProduct(buildProductInput({ title, ...overrides }));
  const product = await ProductModel.findOne({ title }).lean().orFail();
  return String(product._id);
};

const signIn = async (role: "ADMIN" | "USER") => {
  const user = await UserModel.create(
    buildUserDocumentInput({ name: "세션 사용자", role }),
  );
  const token = await encrypt({
    id: user._id.toString(),
    role,
    type: "REFRESH",
  });
  vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });
  return user._id.toString();
};

describe("featureProductBinding", () => {
  let featureId: string;

  beforeEach(async () => {
    const feature = await FeatureModel.create(buildPremiumFeatureInput());
    featureId = String(feature._id);
    await signIn("ADMIN");
  });

  describe("listAdminFeatureProductBindings", () => {
    it("세션이 없으면 UNAUTHENTICATED를 던진다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(
        listAdminFeatureProductBindings(featureId, {}),
      ).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    });

    it("관리자가 아니면 FORBIDDEN을 던진다", async () => {
      await signIn("USER");

      await expect(
        listAdminFeatureProductBindings(featureId, {}),
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("프리미엄 상품만 리턴한다", async () => {
      await createBindableProduct("프리미엄 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      await createBindableProduct("일반 청첩장", { isPremium: false });

      const page = await listAdminFeatureProductBindings(featureId, {});

      expect(page.items.map((item) => item.title)).toEqual(["프리미엄 청첩장"]);
    });

    it("휴지통에 있는 상품은 제외한다", async () => {
      const productId = await createBindableProduct("삭제될 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      await softDeleteProduct(productId);

      const page = await listAdminFeatureProductBindings(featureId, {});

      expect(page.items).toEqual([]);
    });

    it("이 기능을 쓰는 상품은 attached로 표시한다", async () => {
      await createBindableProduct("붙은 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      const other = await FeatureModel.create(
        buildPremiumFeatureDocumentInput({ code: "OTHER" }),
      );
      await createBindableProduct("안 붙은 청첩장", {
        isPremium: true,
        featureIds: [String(other._id)],
      });

      const page = await listAdminFeatureProductBindings(featureId, {});

      expect(
        Object.fromEntries(
          page.items.map((item) => [item.title, item.attached]),
        ),
      ).toEqual({ "붙은 청첩장": true, "안 붙은 청첩장": false });
    });

    it("attached=attached면 연결된 상품만, unattached면 연결 안 된 상품만 좁힌다", async () => {
      await createBindableProduct("붙은 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      await createBindableProduct("안 붙은 청첩장", {
        isPremium: true,
      });

      const attachedPage = await listAdminFeatureProductBindings(featureId, {
        attached: "attached",
      });
      const unattachedPage = await listAdminFeatureProductBindings(featureId, {
        attached: "unattached",
      });

      expect(attachedPage.items.map((item) => item.title)).toEqual([
        "붙은 청첩장",
      ]);
      expect(unattachedPage.items.map((item) => item.title)).toEqual([
        "안 붙은 청첩장",
      ]);
    });

    it("검색어로 상품명을 부분일치 조회한다", async () => {
      await createBindableProduct("봄맞이 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      await createBindableProduct("겨울 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });

      const page = await listAdminFeatureProductBindings(featureId, {
        q: "봄맞이",
      });

      expect(page.items.map((item) => item.title)).toEqual(["봄맞이 청첩장"]);
    });

    it("검색어 대소문자를 무시한다", async () => {
      await createBindableProduct("Spring Invitation", {
        isPremium: true,
        featureIds: [featureId],
      });

      const page = await listAdminFeatureProductBindings(featureId, {
        q: "spring",
      });

      expect(page.items).toHaveLength(1);
    });

    // 정규식 특수문자가 그대로 들어가면 쿼리가 깨지거나 의도치 않게 매칭된다.
    it("정규식 특수문자를 글자 그대로 찾는다", async () => {
      await createBindableProduct("청첩장 (봄)", {
        isPremium: true,
        featureIds: [featureId],
      });
      await createBindableProduct("청첩장 봄", {
        isPremium: true,
        featureIds: [featureId],
      });

      const page = await listAdminFeatureProductBindings(featureId, {
        q: "(봄)",
      });

      expect(page.items.map((item) => item.title)).toEqual(["청첩장 (봄)"]);
    });

    it("offset 페이지가 total과 totalPages를 반환한다", async () => {
      for (let i = 0; i < 3; i += 1) {
        await createBindableProduct(`청첩장 ${i}`, {
          isPremium: true,
          featureIds: [featureId],
        });
      }

      const first = await listAdminFeatureProductBindings(featureId, {
        limit: 2,
        page: 1,
      });
      expect(first.items).toHaveLength(2);
      expect(first).toMatchObject({
        total: 3,
        page: 1,
        limit: 2,
        totalPages: 2,
      });

      const second = await listAdminFeatureProductBindings(featureId, {
        limit: 2,
        page: 2,
      });

      expect(second.items).toHaveLength(1);
      expect(second.totalPages).toBe(2);
      const titles = [...first.items, ...second.items].map((i) => i.title);
      expect(new Set(titles).size).toBe(3);
    });

    it("범위를 벗어난 page는 빈 페이지와 전체 건수를 반환한다", async () => {
      await createBindableProduct("청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      const result = await listAdminFeatureProductBindings(featureId, {
        page: 2,
      });
      expect(result.items).toEqual([]);
      expect(result).toMatchObject({ total: 1, page: 2, totalPages: 1 });
    });

    it.each(["createdAt", "title", "price"] as const)(
      "%s를 양방향 정렬한다",
      async (sort) => {
        const firstId = await createBindableProduct("가 상품", {
          isPremium: true,
          featureIds: [featureId],
          price: 1000,
        });
        const secondId = await createBindableProduct("나 상품", {
          isPremium: true,
          featureIds: [featureId],
          price: 2000,
        });
        if (sort === "createdAt") {
          await ProductModel.updateOne(
            { _id: firstId },
            { $set: { createdAt: new Date("2026-01-01") } },
            { timestamps: false, overwriteImmutable: true },
          );
          await ProductModel.updateOne(
            { _id: secondId },
            { $set: { createdAt: new Date("2026-02-01") } },
            { timestamps: false, overwriteImmutable: true },
          );
        }
        const asc = await listAdminFeatureProductBindings(featureId, {
          sort,
          direction: "asc",
        });
        const desc = await listAdminFeatureProductBindings(featureId, {
          sort,
          direction: "desc",
        });
        expect(asc.items.map((item) => item.id)).toEqual([firstId, secondId]);
        expect(desc.items.map((item) => item.id)).toEqual([secondId, firstId]);
      },
    );
  });

  describe("attachPremiumFeatureToProduct", () => {
    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition $category를 던지고 상품의 기능을 바꾸지 않는다",
      async ({ role, code }) => {
        const other = await FeatureModel.create(
          buildPremiumFeatureDocumentInput({ code: "OTHER" }),
        );
        const productId = await createBindableProduct("봄맞이 청첩장", {
          isPremium: true,
          featureIds: [String(other._id)],
        });
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(
          attachPremiumFeatureToProduct(productId, featureId),
        ).rejects.toMatchObject({ code });

        const saved = await ProductModel.findById(productId).lean();
        expect(saved?.featureIds?.map(String)).toEqual([String(other._id)]);
      },
    );

    it("기존 기능을 유지한 채 상품의 featureIds에 기능을 추가한다", async () => {
      const other = await FeatureModel.create(
        buildPremiumFeatureDocumentInput({ code: "OTHER" }),
      );
      const productId = await createBindableProduct("봄맞이 청첩장", {
        isPremium: true,
        featureIds: [String(other._id)],
      });

      await attachPremiumFeatureToProduct(productId, featureId);

      const saved = await ProductModel.findById(productId).lean();
      expect(saved?.featureIds?.map(String)).toEqual([
        String(other._id),
        featureId,
      ]);
    });

    it("이미 붙어 있으면 중복으로 넣지 않는다", async () => {
      const productId = await createBindableProduct("봄맞이 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });

      await attachPremiumFeatureToProduct(productId, featureId);

      const saved = await ProductModel.findById(productId).lean();
      expect(saved?.featureIds).toHaveLength(1);
    });

    // isPremium이 false면 서비스가 featureIds를 비우므로, 붙여도 조용히 사라진다.
    it("프리미엄 상품이 아니면 VALIDATION을 던진다", async () => {
      const productId = await createBindableProduct("일반 청첩장", {
        isPremium: false,
      });

      await expect(
        attachPremiumFeatureToProduct(productId, featureId),
      ).rejects.toMatchObject({ code: "VALIDATION" });
    });

    it("휴지통에 있는 상품이면 NOT_FOUND를 던진다", async () => {
      const productId = await createBindableProduct("삭제될 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      await softDeleteProduct(productId);

      await expect(
        attachPremiumFeatureToProduct(productId, featureId),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("존재하지 않는 기능이면 NOT_FOUND를 던진다", async () => {
      const productId = await createBindableProduct("봄맞이 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });
      const missingFeatureId = new mongoose.Types.ObjectId().toString();

      await expect(
        attachPremiumFeatureToProduct(productId, missingFeatureId),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
  });

  describe("detachPremiumFeatureFromProduct", () => {
    it.each([
      { condition: "세션이 없으면", role: null, code: "UNAUTHENTICATED" },
      { condition: "관리자가 아니면", role: "USER", code: "FORBIDDEN" },
    ] as const)(
      "$condition $category를 던지고 상품의 기능을 바꾸지 않는다",
      async ({ role, code }) => {
        const other = await FeatureModel.create(
          buildPremiumFeatureDocumentInput({ code: "OTHER" }),
        );
        const productId = await createBindableProduct("봄맞이 청첩장", {
          isPremium: true,
          featureIds: [featureId, String(other._id)],
        });
        if (role) await signIn(role);
        else vi.mocked(getCookie).mockResolvedValue(undefined);

        await expect(
          detachPremiumFeatureFromProduct(productId, featureId),
        ).rejects.toMatchObject({ code });

        const saved = await ProductModel.findById(productId).lean();
        expect(saved?.featureIds?.map(String)).toEqual([
          featureId,
          String(other._id),
        ]);
      },
    );

    it("상품의 featureIds에서 기능을 뺀다", async () => {
      const other = await FeatureModel.create(
        buildPremiumFeatureDocumentInput({ code: "OTHER" }),
      );
      const productId = await createBindableProduct("봄맞이 청첩장", {
        isPremium: true,
        featureIds: [featureId, String(other._id)],
      });

      await detachPremiumFeatureFromProduct(productId, featureId);

      const saved = await ProductModel.findById(productId).lean();
      expect(saved?.featureIds?.map(String)).toEqual([String(other._id)]);
    });

    // 마지막 기능을 빼면 isPremium인데 featureIds가 비어 product.schema의 refine을
    // 통과하지 못해 그 상품은 이후 수정 저장이 전부 막힌다.
    it("마지막 기능이면 차단하고 그대로 둔다", async () => {
      const productId = await createBindableProduct("봄맞이 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });

      await expect(
        detachPremiumFeatureFromProduct(productId, featureId),
      ).rejects.toMatchObject({ code: "VALIDATION" });

      const saved = await ProductModel.findById(productId).lean();
      expect(saved?.featureIds?.map(String)).toEqual([featureId]);
    });

    it("차단 메시지에 상품명을 담는다", async () => {
      const productId = await createBindableProduct("봄맞이 청첩장", {
        isPremium: true,
        featureIds: [featureId],
      });

      await expect(
        detachPremiumFeatureFromProduct(productId, featureId),
      ).rejects.toMatchObject({
        message: expect.stringContaining("봄맞이 청첩장"),
      });
    });

    it("존재하지 않는 상품이면 NOT_FOUND를 던진다", async () => {
      const missingProductId = new mongoose.Types.ObjectId().toString();

      await expect(
        detachPremiumFeatureFromProduct(missingProductId, featureId),
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
  });
});
