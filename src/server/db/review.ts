import "server-only";
import type { Model, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";

interface ReviewDb {
  productId: Types.ObjectId;
  userId: Types.ObjectId;
  orderId: Types.ObjectId;
  rating: number;
  content: string;
  images: string[];
}

interface ReviewDocument extends ReviewDb {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const reviewDocumentSchema = new Schema<ReviewDocument>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // 실구매 인증 리뷰 — 주문 하나당 리뷰 하나로 제한한다(아래 unique 인덱스).
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    content: { type: String, required: true },
    images: { type: [String], default: [] },
  },
  { timestamps: true },
);

// 상품 상세의 리뷰 목록(최신순) 조회 전용.
reviewDocumentSchema.index({ productId: 1, createdAt: -1 });

// 관리자 리뷰 목록의 rating 필터 전용 — 이 목록 자체엔 전용 index가 아직 없었다
// (기존 갭). rating 필터를 추가하는 김에 그 경로만 최소한으로 커버한다.
reviewDocumentSchema.index({ rating: 1, createdAt: -1, _id: -1 });

// 주문 하나당 리뷰 1개만 허용 — 중복 작성 방지 + "이 주문 이미 리뷰 썼는지" 조회도 겸한다.
reviewDocumentSchema.index({ orderId: 1 }, { unique: true });

// HMR 시 중복 등록을 막고 쿼리 오버로드가 충돌하지 않도록 기존 모델의 타입을 명시한다.
const ReviewModel =
  (mongoose.models.Review as Model<ReviewDocument>) ||
  mongoose.model<ReviewDocument>("Review", reviewDocumentSchema);

export { ReviewModel, type ReviewDb, type ReviewDocument };
