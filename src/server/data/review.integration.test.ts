import "server-only";
import { assert, describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/server/db/connect";
import { buildOrderInput } from "@test/support/factories/build-order-input";
import { buildProductInput } from "@test/support/factories/build-product-input";
import { buildUserDocumentInput } from "@test/support/factories/user";
import { insertProduct } from "@test/support/setup/seed-product";
import { signIn, signOut } from "@test/support/setup/sign-in";
import { clearCollections } from "@test/support/setup/clear-collections";
import type { AppError } from "@/domain/error";
import { OrderModel } from "@/server/db/order";
import { ProductModel } from "@/server/db/product";
import { ReviewModel } from "@/server/db/review";
import { UserModel } from "@/server/db/user";
import { getCookie } from "@/server/data/cookie";
import {
  createReview,
  deleteAdminReview,
  deleteReview,
  listAdminReviews,
  listProductReviews,
  updateReview,
} from "@/server/data/review";

// requireAdmin은 대체하지 않는다. 세션 입력(쿠키)만 제공한다.
vi.mock("@/server/data/cookie", () => ({ getCookie: vi.fn() }));

// 지정한 사용자로 로그인한 뒤 실제 공개 함수를 호출한다.
const createReviewAs = async (
  userId: string,
  input: Parameters<typeof createReview>[0],
) => {
  await signIn({ userId });
  return createReview(input);
};

describe("review", () => {
  let productId: string;

  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
    vi.mocked(getCookie).mockReset().mockResolvedValue(undefined);

    const productInput = buildProductInput({ title: "리뷰 대상 상품" });
    await insertProduct(productInput);
    const savedProduct = await ProductModel.findOne({
      title: productInput.title,
    })
      .lean()
      .orFail();
    productId = savedProduct._id.toString();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  const createOrder = async (
    overrides: Partial<{ userId: string; orderStatus: string }> = {},
  ) => {
    const userId = overrides.userId ?? new mongoose.Types.ObjectId().toString();
    const input = buildOrderInput({
      userId,
      product: { ...buildOrderInput().product, productId },
    });
    const order = await OrderModel.create({
      merchantUid: `test-${new mongoose.Types.ObjectId().toString()}`,
      userId,
      buyerName: input.buyerName,
      buyerEmail: input.buyerEmail,
      buyerPhone: input.buyerPhone,
      product: input.product,
      finalPrice: input.product.pricing.discountedPrice,
      payMethod: input.payMethod,
      orderStatus: overrides.orderStatus ?? "COMPLETED",
    });
    return { order, userId };
  };

  describe("createReview", () => {
    it("완료된 주문의 소유자는 리뷰를 작성할 수 있고 상품 평점 캐시가 갱신된다", async () => {
      const { order, userId } = await createOrder();

      const review = await createReviewAs(userId, {
        orderId: order._id.toString(),
        rating: 5,
        content: "만족스러운 상품이었어요.",
        images: [],
      });

      expect(review.rating).toBe(5);
      expect(review.isOwner).toBe(true);

      const product = await ProductModel.findById(productId).lean().orFail();
      expect(product.ratingAverage).toBe(5);
      expect(product.ratingCount).toBe(1);
    });

    it("본인 주문이 아니면 FORBIDDEN을 던진다", async () => {
      const { order } = await createOrder();
      const otherUserId = new mongoose.Types.ObjectId().toString();

      await expect(
        createReviewAs(otherUserId, {
          orderId: order._id.toString(),
          rating: 5,
          content: "내 주문이 아님",
          images: [],
        }),
      ).rejects.toMatchObject({
        category: "FORBIDDEN",
      } satisfies Partial<AppError>);
    });

    it("주문이 COMPLETED가 아니면 VALIDATION을 던진다", async () => {
      const { order, userId } = await createOrder({ orderStatus: "CONFIRMED" });

      await expect(
        createReviewAs(userId, {
          orderId: order._id.toString(),
          rating: 5,
          content: "아직 발행 전",
          images: [],
        }),
      ).rejects.toMatchObject({
        category: "VALIDATION",
      } satisfies Partial<AppError>);
    });

    it("같은 주문에 중복으로 작성하면 VALIDATION을 던진다", async () => {
      const { order, userId } = await createOrder();
      const input = {
        orderId: order._id.toString(),
        rating: 4,
        content: "첫 리뷰",
        images: [] as string[],
      };
      await createReviewAs(userId, input);

      await expect(
        createReview({ ...input, content: "중복 시도" }),
      ).rejects.toMatchObject({
        category: "VALIDATION",
      } satisfies Partial<AppError>);
    });

    it("세션이 없으면 작성·수정·삭제를 UNAUTHENTICATED로 거절한다", async () => {
      const { order, userId } = await createOrder();
      const input = {
        orderId: order._id.toString(),
        rating: 5,
        content: "만족스러운 상품이었어요.",
        images: [],
      };
      const review = await createReviewAs(userId, input);
      signOut();

      const results = await Promise.allSettled([
        createReview(input),
        updateReview({ reviewId: review.id, rating: 1 }),
        deleteReview(review.id),
      ]);

      expect(results).toMatchObject(
        Array(3).fill({ reason: { category: "UNAUTHENTICATED" } }),
      );
      const stored = await ReviewModel.findById(review.id).lean().orFail();
      expect(stored.rating).toBe(5);
    });
  });

  describe("updateReview", () => {
    it("평점을 바꾸면 상품 평점 캐시가 재계산된다", async () => {
      const { order, userId } = await createOrder();
      const review = await createReviewAs(userId, {
        orderId: order._id.toString(),
        rating: 3,
        content: "보통이에요",
        images: [],
      });

      await updateReview({
        reviewId: review.id,
        rating: 1,
      });

      const product = await ProductModel.findById(productId).lean().orFail();
      expect(product.ratingAverage).toBe(1);
    });

    it("작성자가 아니면 FORBIDDEN을 던진다", async () => {
      const { order, userId } = await createOrder();
      const review = await createReviewAs(userId, {
        orderId: order._id.toString(),
        rating: 3,
        content: "보통이에요",
        images: [],
      });

      await signIn();

      await expect(
        updateReview({
          reviewId: review.id,
          content: "몰래 수정 시도",
        }),
      ).rejects.toMatchObject({
        category: "FORBIDDEN",
      } satisfies Partial<AppError>);
    });
  });

  describe("deleteReview / deleteAdminReview", () => {
    it("마지막 리뷰를 삭제하면 평점 캐시가 0으로 되돌아간다", async () => {
      const { order, userId } = await createOrder();
      const review = await createReviewAs(userId, {
        orderId: order._id.toString(),
        rating: 5,
        content: "삭제될 리뷰",
        images: [],
      });

      await deleteReview(review.id);

      const product = await ProductModel.findById(productId).lean().orFail();
      expect(product.ratingAverage).toBe(0);
      expect(product.ratingCount).toBe(0);
      expect(await ReviewModel.findById(review.id).lean()).toBeNull();
    });

    it("작성자가 아니면 삭제 시 FORBIDDEN을 던진다", async () => {
      const { order, userId } = await createOrder();
      const review = await createReviewAs(userId, {
        orderId: order._id.toString(),
        rating: 5,
        content: "삭제될 리뷰",
        images: [],
      });

      await signIn();

      await expect(deleteReview(review.id)).rejects.toMatchObject({
        category: "FORBIDDEN",
      } satisfies Partial<AppError>);
    });

    it("어드민은 작성자가 아니어도 삭제할 수 있다", async () => {
      const { order, userId } = await createOrder();
      const review = await createReviewAs(userId, {
        orderId: order._id.toString(),
        rating: 5,
        content: "어드민이 지울 리뷰",
        images: [],
      });

      await signIn({ role: "ADMIN" });

      await deleteAdminReview(review.id);

      expect(await ReviewModel.findById(review.id).lean()).toBeNull();
    });

    it.each([
      [undefined, "UNAUTHENTICATED"],
      ["USER", "FORBIDDEN"],
    ] as const)(
      "세션 역할이 %s이면 어드민 삭제를 %s로 거부하고 리뷰를 남긴다",
      async (role, category) => {
        const { order, userId } = await createOrder();
        const review = await createReviewAs(userId, {
          orderId: order._id.toString(),
          rating: 5,
          content: "남아야 할 리뷰",
          images: [],
        });
        if (role) await signIn({ role });
        else signOut();

        await expect(deleteAdminReview(review.id)).rejects.toMatchObject({
          category,
        } satisfies Partial<AppError>);

        expect(await ReviewModel.findById(review.id).lean()).not.toBeNull();
        const product = await ProductModel.findById(productId).lean().orFail();
        expect(product.ratingAverage).toBe(5);
        expect(product.ratingCount).toBe(1);
      },
    );
  });

  describe("listProductReviews", () => {
    it("작성자 이름을 마스킹하고 조회자 기준 isOwner를 계산한다", async () => {
      const author = await UserModel.create(
        buildUserDocumentInput({ name: "김민준" }),
      );
      const { order } = await createOrder({ userId: author._id.toString() });
      await createReviewAs(author._id.toString(), {
        orderId: order._id.toString(),
        rating: 4,
        content: "마스킹 확인용",
        images: [],
      });

      const page = await listProductReviews({
        productId,
        viewerUserId: author._id.toString(),
      });

      expect(page.items).toMatchObject([
        { authorName: "김*준", isOwner: true },
      ]);
    });

    it("RATING_HIGH 정렬은 평점 높은 순으로 반환한다", async () => {
      const ratings = [2, 5, 3];
      for (const rating of ratings) {
        const { order, userId } = await createOrder();
        await createReviewAs(userId, {
          orderId: order._id.toString(),
          rating,
          content: `평점 ${rating}`,
          images: [],
        });
      }

      const page = await listProductReviews({
        productId,
        sort: "RATING_HIGH",
      });

      expect(page.items.map((item) => item.rating)).toEqual([5, 3, 2]);
    });

    it("limit보다 리뷰가 많으면 nextCursor를 반환하고 더보기로 나머지를 가져온다", async () => {
      for (let i = 0; i < 3; i += 1) {
        const { order, userId } = await createOrder();
        await createReviewAs(userId, {
          orderId: order._id.toString(),
          rating: 5,
          content: `리뷰 ${i}`,
          images: [],
        });
      }

      const firstPage = await listProductReviews({
        productId,
        limit: 2,
      });
      expect(firstPage.items).toHaveLength(2);
      assert.exists(firstPage.nextCursor);

      const secondPage = await listProductReviews({
        productId,
        limit: 2,
        cursor: firstPage.nextCursor,
      });
      expect(secondPage.items).toHaveLength(1);
      expect(secondPage.nextCursor).toBeNull();
    });
  });

  describe("listAdminReviews", () => {
    beforeEach(async () => {
      await signIn({ role: "ADMIN" });
    });

    it.each([
      [undefined, "UNAUTHENTICATED"],
      ["USER", "FORBIDDEN"],
    ] as const)(
      "세션 역할이 %s이면 목록 조회를 %s로 거부한다",
      async (role, category) => {
        vi.mocked(getCookie).mockResolvedValue(undefined);
        if (role) await signIn({ role });

        await expect(listAdminReviews({})).rejects.toMatchObject({
          category,
        } satisfies Partial<AppError>);
      },
    );

    const createReviewFixture = async (overrides?: {
      userInput?: Parameters<typeof buildUserDocumentInput>[0];
      productInput?: Parameters<typeof buildProductInput>[0];
      rating?: number;
      content?: string;
      authorName?: string;
    }) => {
      const user = await UserModel.create(
        buildUserDocumentInput(overrides?.userInput),
      );
      await insertProduct(buildProductInput(overrides?.productInput));
      const product = await ProductModel.findOne({
        title: overrides?.productInput?.title ?? "테스트 샘플 상품",
      })
        .lean()
        .orFail();

      return ReviewModel.create({
        productId: product._id,
        userId: user._id,
        orderId: new mongoose.Types.ObjectId(),
        rating: overrides?.rating ?? 5,
        content: overrides?.content ?? "만족스러운 상품입니다.",
        ...(overrides?.authorName ? { authorName: overrides.authorName } : {}),
      });
    };

    it("검색 조건이 없으면 createdAt 내림차순으로 전체를 리턴한다", async () => {
      await createReviewFixture({ productInput: { title: "상품A" } });
      await createReviewFixture({ productInput: { title: "상품B" } });

      const result = await listAdminReviews({});

      expect(result.items).toHaveLength(2);
    });

    it("페이지 번호를 넘기지 않으면 1쪽을 조회한다", async () => {
      await createReviewFixture();

      const result = await listAdminReviews({});

      expect(result.page).toBe(1);
      expect(result.items).toHaveLength(1);
    });

    it("작성자 이메일과 현재 이름으로는 검색하지 않는다", async () => {
      await createReviewFixture({
        userInput: { email: "chulsoo@example.com", name: "ChulSoo" },
        authorName: "C*****o",
      });

      expect((await listAdminReviews({ q: "chulsoo" })).items).toHaveLength(0);
      expect((await listAdminReviews({ q: "C*****o" })).items).toHaveLength(1);
    });

    it("상품명 부분일치로 찾는다", async () => {
      await createReviewFixture({ productInput: { title: "봄맞이 한정판" } });
      await createReviewFixture({ productInput: { title: "가을 신상품" } });

      const result = await listAdminReviews({ q: "봄맞이" });

      expect(result.items.map((r) => r.productTitle)).toEqual([
        "봄맞이 한정판",
      ]);
    });

    it("작성자명과 상품명 중 어느 쪽에 걸려도 찾는다", async () => {
      await createReviewFixture({
        authorName: "김*준",
        productInput: { title: "무관한 상품" },
      });
      await createReviewFixture({
        userInput: { name: "다른 작성자" },
        productInput: { title: "김*준 상품" },
      });
      await createReviewFixture({
        userInput: { name: "또 다른 작성자" },
        productInput: { title: "무관한 상품2" },
      });

      const result = await listAdminReviews({ q: "김*준" });

      expect(result.items).toHaveLength(2);
    });

    it("작성자명 검색에서 영문 대소문자를 무시한다", async () => {
      await createReviewFixture({
        authorName: "C*****o",
      });

      const result = await listAdminReviews({ q: "c*****O" });

      expect(result.items).toHaveLength(1);
    });

    it("정규식 특수문자를 글자 그대로 찾는다", async () => {
      await createReviewFixture({ productInput: { title: "청첩장 (한정판)" } });
      await createReviewFixture({ productInput: { title: "청첩장 한정판" } });

      const result = await listAdminReviews({ q: "(한정판)" });

      expect(result.items.map((r) => r.productTitle)).toEqual([
        "청첩장 (한정판)",
      ]);
    });

    it("조건에 맞는 리뷰가 없으면 빈 배열을 리턴한다", async () => {
      await createReviewFixture({});

      const result = await listAdminReviews({ q: "없는사람" });

      expect(result.items).toEqual([]);
    });

    it("검색어와 offset 페이지를 함께 적용한다", async () => {
      for (let i = 0; i < 3; i += 1) {
        await createReviewFixture({
          authorName: `김*${i}`,
        });
      }
      await createReviewFixture({
        authorName: "이*영",
      });

      const first = await listAdminReviews({
        q: "김*",
        limit: 2,
        page: 1,
      });
      expect(first.items).toHaveLength(2);
      expect(first.total).toBe(3);

      const second = await listAdminReviews({
        q: "김*",
        limit: 2,
        page: 2,
      });

      expect(second.items).toHaveLength(1);
      expect(second.totalPages).toBe(2);
    });

    it("범위를 벗어난 page는 빈 페이지와 전체 건수를 반환한다", async () => {
      await createReviewFixture({});
      const result = await listAdminReviews({ page: 2 });
      expect(result.items).toEqual([]);
      expect(result).toMatchObject({ total: 1, page: 2, totalPages: 1 });
    });

    it.each(["createdAt", "rating"] as const)(
      "%s를 양방향 정렬한다",
      async (sort) => {
        const first = await createReviewFixture({ rating: 1 });
        const second = await createReviewFixture({ rating: 5 });
        if (sort === "createdAt") {
          await ReviewModel.updateOne(
            { _id: first._id },
            { $set: { createdAt: new Date("2026-01-01") } },
            { timestamps: false, overwriteImmutable: true },
          );
          await ReviewModel.updateOne(
            { _id: second._id },
            { $set: { createdAt: new Date("2026-02-01") } },
            { timestamps: false, overwriteImmutable: true },
          );
        }
        const asc = await listAdminReviews({
          sort,
          direction: "asc",
        });
        const desc = await listAdminReviews({
          sort,
          direction: "desc",
        });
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

    it("같은 정렬 값이면 _id로 tie-break한다", async () => {
      const first = await createReviewFixture({ rating: 3 });
      const second = await createReviewFixture({ rating: 3 });
      const result = await listAdminReviews({ sort: "rating" });
      expect(result.items.map((item) => item.id)).toEqual(
        [first._id.toString(), second._id.toString()].sort().reverse(),
      );
    });

    it("rating query 없이 모든 평점의 리뷰를 반환한다", async () => {
      const target = await createReviewFixture({ rating: 2 });
      const other = await createReviewFixture({ rating: 5 });

      const result = await listAdminReviews({});

      expect(result.items.map((item) => item.id).sort()).toEqual(
        [target._id.toString(), other._id.toString()].sort(),
      );
    });

    it("작성자명은 저장된 표시명을 우선하고 없으면 현재 이름을 마스킹한다", async () => {
      await createReviewFixture({
        userInput: { name: "김민준" },
        authorName: "저*장",
        productInput: { title: "상품A" },
      });
      await createReviewFixture({
        userInput: { name: "이영희", email: "younghee@example.com" },
        productInput: { title: "상품B" },
      });

      const result = await listAdminReviews({
        sort: "createdAt",
        direction: "asc",
      });

      expect(result.items.map((item) => item.authorName)).toEqual([
        "저*장",
        "이*희",
      ]);
    });

    it("작성자 계정이 없고 표시명도 없으면 탈퇴한 회원으로 표시한다", async () => {
      const review = await createReviewFixture();
      await UserModel.deleteOne({ _id: review.userId });

      const result = await listAdminReviews({});

      expect(result.items.map((item) => item.authorName)).toEqual([
        "탈퇴한 회원",
      ]);
    });

    it("리뷰 작성 때 표시명을 저장해 이후 이름이 바뀌어도 유지한다", async () => {
      const author = await UserModel.create(
        buildUserDocumentInput({ name: "김민준" }),
      );
      const { order } = await createOrder({ userId: author._id.toString() });
      await createReviewAs(author._id.toString(), {
        orderId: order._id.toString(),
        rating: 4,
        content: "표시명 저장 확인용",
        images: [],
      });
      await UserModel.updateOne({ _id: author._id }, { name: "박철수" });
      await signIn({ role: "ADMIN" });

      const result = await listAdminReviews({});

      expect(result.items.map((item) => item.authorName)).toEqual(["김*준"]);
    });

    it("검색어와 평점 정렬은 함께 적용한다", async () => {
      const lower = await createReviewFixture({
        rating: 2,
        authorName: "김*준",
      });
      const higher = await createReviewFixture({
        rating: 4,
        authorName: "김*영",
      });

      const result = await listAdminReviews({
        q: "김*",
        sort: "rating",
        direction: "asc",
      });

      expect(result.items.map((item) => item.id)).toEqual([
        lower._id.toString(),
        higher._id.toString(),
      ]);
    });
  });
});
