import "server-only";
import type { Model, Types } from "mongoose";
import mongoose, { Schema } from "mongoose";

// Guestbook 문서 인터페이스
interface GuestbookDocument {
  _id: Types.ObjectId | string;
  mobileInvitationId: Types.ObjectId | string;
  author: string; // 작성자 이름
  message: string; // 방명록 내용
  password: string; // 수정/삭제를 위한 비밀번호
  isPrivate: boolean; // 주인만 보기 여부
  createdAt: Date;
  updatedAt: Date;
}

// Mongoose 스키마 정의
const guestbookDocumentSchema = new Schema<GuestbookDocument>(
  {
    mobileInvitationId: {
      type: Schema.Types.ObjectId,
      ref: "MobileInvitation",
      required: true,
      index: true, // 특정 청첩장의 방명록을 조회하는 경우가 많으므로 인덱스 추가
    },
    author: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
    isPrivate: {
      type: Boolean,
      default: false, // 기본값은 전체 공개
    },
  },
  {
    timestamps: true,
  },
);

// HMR 시 중복 등록을 막고 쿼리 오버로드가 충돌하지 않도록 기존 모델의 타입을 명시한다.
const GuestbookModel =
  (mongoose.models.Guestbook as Model<GuestbookDocument>) ||
  mongoose.model<GuestbookDocument>("Guestbook", guestbookDocumentSchema);

export { GuestbookModel, type GuestbookDocument };
