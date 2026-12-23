import "server-only";
import mongoose from "mongoose";
import type { ReviewDocument } from "@/server/db/review";
import type { OrderDocument } from "@/server/db/order";
import { ReviewModel } from "@/server/db/review";
import { OrderModel } from "@/server/db/order";
import { ProductModel } from "@/server/db/product";
import { dbConnect } from "@/server/db/connect";
import {
  decodeCursor,
  encodeCursor,
  isValidPageLimit,
  DEFAULT_PAGE_SIZE,
} from "@/domain/cursor";
import { escapeRegExp } from "@/lib/escape-reg-exp";
import { maskName } from "@/lib/mask-name";
import { AppError } from "@/domain/error";
import type { AdminReviewListRequest } from "@/domain/schemas/admin-review-list";
import type {
  AdminReviewListPage,
  ReviewJson,
  ReviewListPage,
  ReviewSortType,
} from "@/domain/review";
import { ADMIN_REVIEW_SORT_KEYS, REVIEW_PAGE_SIZE } from "@/domain/review";
import { getUser, requireAdmin, requireAuth } from "./auth";

// 작성 시점 표시명(스냅샷)을 우선하고, 없으면 현재 이름을 마스킹해 쓴다.
const resolveReviewAuthorName = ({
  snapshot,
  name,
}: {
  snapshot?: string | undefined;
  name?: string | undefined;
}) => snapshot || (name ? maskName(name) : "탈퇴한 회원");

const REVIEW_SORT_SPEC: Record<ReviewSortType, Record<string, 1 | -1>> = {
  LATEST: { createdAt: -1, _id: -1 },
  RATING_HIGH: { rating: -1, createdAt: -1, _id: -1 },
  RATING_LOW: { rating: 1, createdAt: -1, _id: -1 },
};

interface DecodedCursor {
  createdAt: Date;
  id: string;
  secondary?: number;
}

// LATEST는 (createdAt, _id) 2단, RATING_HIGH/LOW는 (rating, createdAt, _id) 3단
// 튜플 비교를 $or로 펼친다 — 프로젝트 커서 페이징 관례(admin 목록들)와 동일한 형태.
const buildReviewCursorOr = (
  sort: ReviewSortType,
  decoded: DecodedCursor,
): Record<string, unknown>[] => {
  const idLt = { _id: { $lt: new mongoose.Types.ObjectId(decoded.id) } };

  if (sort === "LATEST") {
    return [
      { createdAt: { $lt: decoded.createdAt } },
      { createdAt: decoded.createdAt, ...idLt },
    ];
  }

  if (decoded.secondary === undefined) {
    throw new AppError("VALIDATION", "잘못된 페이지 커서입니다.");
  }

  const ratingCmp =
    sort === "RATING_HIGH"
      ? { $lt: decoded.secondary }
      : { $gt: decoded.secondary };

  return [
    { rating: ratingCmp },
    { rating: decoded.secondary, createdAt: { $lt: decoded.createdAt } },
    { rating: decoded.secondary, createdAt: decoded.createdAt, ...idLt },
  ];
};

interface ReviewCore {
  _id: mongoose.Types.ObjectId | string;
  productId: mongoose.Types.ObjectId | string;
  userId: mongoose.Types.ObjectId | string;
  rating: number;
  content: string;
  images: string[];
  createdAt: Date;
  updatedAt: Date;
}

// authorName은 이미 표시용으로 확정된 문자열을 받는다 — 마스킹 여부(사용자용 마스킹 vs
// 어드민용 실명)는 호출자가 맥락에 맞게 결정해서 넘긴다.
const toReviewJSON = (
  review: ReviewCore,
  authorName: string,
  viewerUserId?: string,
): ReviewJson => ({
  _id: review._id.toString(),
  productId: review.productId.toString(),
  authorName,
  rating: review.rating,
  content: review.content,
  images: review.images,
  isOwner:
    viewerUserId !== undefined && review.userId.toString() === viewerUserId,
  createdAt: review.createdAt,
  updatedAt: review.updatedAt,
});

// Review 컬렉션을 소스로 상품 평점 캐시(ratingAverage/ratingCount)를 통째로 재계산한다.
// 증분 계산 대신 전체 재계산을 쓰는 이유: 두 컬렉션 쓰기 순서가 어긋나거나 중간에
// 실패해도 다음 리뷰 write 때 자동으로 정합 상태로 복구된다(자가치유) — Product 문서
// 자체에 대한 백필 마이그레이션은 이 필드 도입 시점에 별도로 필요하다.
const recomputeProductRating = async (
  productId: mongoose.Types.ObjectId | string,
): Promise<void> => {
  const objectId = new mongoose.Types.ObjectId(productId.toString());

  const [result] = await ReviewModel.aggregate<{ avg: number; count: number }>([
    { $match: { productId: objectId } },
    {
      $group: {
        _id: "$productId",
        avg: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  await ProductModel.findByIdAndUpdate(objectId, {
    ratingAverage: result?.avg ?? 0,
    ratingCount: result?.count ?? 0,
  }).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "상품 평점 갱신에 실패했습니다.",
    );
  });
};

type PopulatedAuthor = { _id: mongoose.Types.ObjectId; name: string } | null;

type LeanReviewWithAuthor = Omit<ReviewDocument, "userId"> & {
  userId: PopulatedAuthor;
};

interface ProductReviewsQuery {
  productId: string;
  sort?: ReviewSortType;
  cursor?: string;
  limit?: number;
  viewerUserId?: string;
}

const getProductReviewsPageService = async ({
  productId,
  sort = "LATEST",
  cursor,
  limit = REVIEW_PAGE_SIZE,
  viewerUserId,
}: ProductReviewsQuery): Promise<ReviewListPage> => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(productId)) {
    throw new AppError("VALIDATION", "잘못된 상품입니다.");
  }
  if (!isValidPageLimit(limit)) {
    throw new AppError("VALIDATION", "잘못된 페이지 크기입니다.");
  }

  const filter: Record<string, unknown> = {
    productId: new mongoose.Types.ObjectId(productId),
  };

  if (cursor) {
    const decoded = decodeCursor(cursor);
    if (!decoded) {
      throw new AppError("VALIDATION", "잘못된 페이지 커서입니다.");
    }
    filter.$or = buildReviewCursorOr(sort, decoded);
  }

  const found = await ReviewModel.find(filter)
    .sort(REVIEW_SORT_SPEC[sort])
    .limit(limit + 1)
    .populate<{ userId: PopulatedAuthor }>("userId", "name")
    .lean<LeanReviewWithAuthor[]>()
    .catch((err) => {
      throw new AppError(
        "INTERNAL",
        err instanceof Error ? err.message : "리뷰 목록 조회에 실패했습니다.",
      );
    });

  const hasMore = found.length > limit;
  const reviews = hasMore ? found.slice(0, limit) : found;
  const last = reviews.at(-1);

  return {
    items: reviews.map((review) =>
      toReviewJSON(
        { ...review, userId: review.userId?._id ?? "" },
        resolveReviewAuthorName({
          snapshot: review.authorName,
          name: review.userId?.name,
        }),
        viewerUserId,
      ),
    ),
    nextCursor:
      hasMore && last
        ? encodeCursor({
            createdAt: last.createdAt,
            id: last._id.toString(),
            ...(sort === "LATEST" ? {} : { secondary: last.rating }),
          })
        : null,
  };
};

interface CreateReviewInput {
  orderId: string;
  userId: string;
  rating: number;
  content: string;
  images: string[];
}

const createReviewService = async ({
  orderId,
  userId,
  rating,
  content,
  images,
}: CreateReviewInput): Promise<ReviewJson> => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(orderId)) {
    throw new AppError("NOT_FOUND", "주문을 찾을 수 없습니다.");
  }

  const order = await OrderModel.findById(orderId).lean<OrderDocument>();
  if (!order) {
    throw new AppError("NOT_FOUND", "주문을 찾을 수 없습니다.");
  }
  if (order.userId.toString() !== userId) {
    throw new AppError("FORBIDDEN", "본인 주문에만 리뷰를 작성할 수 있습니다.");
  }
  if (order.orderStatus !== "COMPLETED") {
    throw new AppError(
      "VALIDATION",
      "발행이 완료된 주문만 리뷰를 작성할 수 있습니다.",
    );
  }

  const author = await getUser({ id: userId });
  const authorName = author?.name ? maskName(author.name) : undefined;

  const review = await ReviewModel.create({
    productId: order.product.productId,
    userId,
    orderId,
    ...(authorName === undefined ? {} : { authorName }),
    rating,
    content,
    images,
  }).catch((err) => {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code: number }).code === 11000
    ) {
      throw new AppError(
        "VALIDATION",
        "이미 이 주문에 대한 리뷰를 작성했습니다.",
      );
    }
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "리뷰 작성에 실패했습니다.",
    );
  });

  await recomputeProductRating(review.productId);

  return toReviewJSON(
    review,
    resolveReviewAuthorName({ snapshot: authorName }),
    userId,
  );
};

const createReviewForCurrentUserService = async (
  data: Omit<CreateReviewInput, "userId">,
): Promise<ReviewJson> => {
  const { userId } = await requireAuth();
  return createReviewService({ ...data, userId });
};

interface UpdateReviewInput {
  reviewId: string;
  userId: string;
  rating?: number;
  content?: string;
  images?: string[];
}

const updateReviewService = async ({
  reviewId,
  userId,
  rating,
  content,
  images,
}: UpdateReviewInput): Promise<ReviewJson> => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(reviewId)) {
    throw new AppError("NOT_FOUND", "리뷰를 찾을 수 없습니다.");
  }

  const existing = await ReviewModel.findById(reviewId).lean<ReviewDocument>();
  if (!existing) {
    throw new AppError("NOT_FOUND", "리뷰를 찾을 수 없습니다.");
  }
  if (existing.userId.toString() !== userId) {
    throw new AppError("FORBIDDEN", "본인이 작성한 리뷰만 수정할 수 있습니다.");
  }

  const update: Partial<Pick<ReviewDocument, "rating" | "content" | "images">> =
    {};
  if (rating !== undefined) update.rating = rating;
  if (content !== undefined) update.content = content;
  if (images !== undefined) update.images = images;

  const updated = await ReviewModel.findByIdAndUpdate(reviewId, update, {
    new: true,
    runValidators: true,
  })
    .lean<ReviewDocument>()
    .catch((err) => {
      throw new AppError(
        "INTERNAL",
        err instanceof Error ? err.message : "리뷰 수정에 실패했습니다.",
      );
    });
  if (!updated) {
    throw new AppError("NOT_FOUND", "리뷰를 찾을 수 없습니다.");
  }

  if (rating !== undefined && rating !== existing.rating) {
    await recomputeProductRating(updated.productId);
  }

  const author = updated.authorName ? null : await getUser({ id: userId });
  return toReviewJSON(
    updated,
    resolveReviewAuthorName({
      snapshot: updated.authorName,
      name: author?.name,
    }),
    userId,
  );
};

const updateReviewForCurrentUserService = async (
  data: Omit<UpdateReviewInput, "userId">,
): Promise<ReviewJson> => {
  const { userId } = await requireAuth();
  return updateReviewService({ ...data, userId });
};

const deleteReviewService = async ({
  reviewId,
  userId,
}: {
  reviewId: string;
  userId: string;
}): Promise<void> => {
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(reviewId)) {
    throw new AppError("NOT_FOUND", "리뷰를 찾을 수 없습니다.");
  }

  const existing = await ReviewModel.findById(reviewId).lean<ReviewDocument>();
  if (!existing) {
    throw new AppError("NOT_FOUND", "리뷰를 찾을 수 없습니다.");
  }
  if (existing.userId.toString() !== userId) {
    throw new AppError("FORBIDDEN", "본인이 작성한 리뷰만 삭제할 수 있습니다.");
  }

  await ReviewModel.deleteOne({ _id: reviewId }).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "리뷰 삭제에 실패했습니다.",
    );
  });

  await recomputeProductRating(existing.productId);
};

const deleteReviewForCurrentUserService = async (
  reviewId: string,
): Promise<void> => {
  const { userId } = await requireAuth();
  return deleteReviewService({ reviewId, userId });
};

// 어드민 모더레이션 삭제 — 소유권 검사 없이 어떤 리뷰든 삭제한다, 그래서 자체적으로
// requireAdmin()을 호출해 게이트한다(product.ts의 관리자 전용 함수들과 동일 패턴).
const deleteReviewByAdminService = async (reviewId: string): Promise<void> => {
  await requireAdmin();
  await dbConnect();

  if (!mongoose.isObjectIdOrHexString(reviewId)) {
    throw new AppError("NOT_FOUND", "리뷰를 찾을 수 없습니다.");
  }

  const existing = await ReviewModel.findById(reviewId).lean<ReviewDocument>();
  if (!existing) {
    throw new AppError("NOT_FOUND", "리뷰를 찾을 수 없습니다.");
  }

  await ReviewModel.deleteOne({ _id: reviewId }).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "리뷰 삭제에 실패했습니다.",
    );
  });

  await recomputeProductRating(existing.productId);
};

type LeanAdminReview = Omit<ReviewDocument, "userId" | "productId"> & {
  userId: { name: string } | null;
  productId: { title: string } | null;
};

const listAdminReviews = async ({
  q,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  sort = "createdAt",
  direction = "desc",
}: AdminReviewListRequest): Promise<AdminReviewListPage> => {
  await requireAdmin();

  if (!isValidPageLimit(limit) || !Number.isInteger(page) || page < 1) {
    throw new AppError("VALIDATION", "잘못된 페이지 크기입니다.");
  }
  if (!ADMIN_REVIEW_SORT_KEYS.includes(sort)) {
    throw new AppError("VALIDATION", "잘못된 정렬 기준입니다.");
  }
  if (direction !== "asc" && direction !== "desc") {
    throw new AppError("VALIDATION", "잘못된 정렬 방향입니다.");
  }

  await dbConnect();

  const filter: Record<string, unknown> = {};

  const term = q?.trim();
  if (term) {
    // 표시명 스냅샷과 상품명만 검색한다. 현재 계정 이름은 검색에 사용하지 않는다.
    const regex = { $regex: escapeRegExp(term), $options: "i" };
    const matchedProducts = await ProductModel.find({ title: regex })
      .select("_id")
      .lean();
    filter.$or = [
      { authorName: regex },
      { productId: { $in: matchedProducts.map((product) => product._id) } },
    ];
  }

  const sortDirection = direction === "asc" ? 1 : -1;
  const [reviews, total] = await Promise.all([
    ReviewModel.find(filter)
      .sort({ [sort]: sortDirection, _id: sortDirection })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate<{ userId: { name: string } | null }>("userId", "name")
      .populate<{ productId: { title: string } | null }>("productId", "title")
      .lean<LeanAdminReview[]>(),
    ReviewModel.countDocuments(filter),
  ]).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "리뷰 목록 조회에 실패했습니다.",
    );
  });

  return {
    items: reviews.map((review) => ({
      id: review._id.toString(),
      productTitle: review.productId?.title ?? "삭제된 상품",
      authorName: resolveReviewAuthorName({
        snapshot: review.authorName,
        name: review.userId?.name,
      }),
      rating: review.rating,
      content: review.content,
      createdAt: review.createdAt,
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export {
  getProductReviewsPageService,
  createReviewService,
  createReviewForCurrentUserService,
  updateReviewService,
  updateReviewForCurrentUserService,
  deleteReviewService,
  deleteReviewForCurrentUserService,
  deleteReviewByAdminService,
  listAdminReviews,
};
