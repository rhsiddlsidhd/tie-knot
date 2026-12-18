import "server-only";
import type { Types, Model } from "mongoose";
import mongoose, { Schema } from "mongoose";
import type { UserRole } from "@/domain/user";

interface BaseUser {
  email: string;
  name: string;
  phone: string;
  password: string;
}

interface UserDocument extends BaseUser {
  _id: Types.ObjectId;
  role: UserRole;
  // 스키마가 default: null이라 모든 문서에 항상 존재한다 — optional이 아니라 nullable.
  deletedAt: Date | null;
  passwordResetTokenId: string | null;
  lastPasswordResetRequestedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userDocumentSchema = new Schema<UserDocument>(
  {
    email: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["USER", "ADMIN"], default: "USER" },
    deletedAt: { type: Date, default: null },
    passwordResetTokenId: { type: String, default: null },
    lastPasswordResetRequestedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// 관리자 전역 사용자 목록(전체) 전용 — getAdminUsersPageService의
// (createdAt desc, _id desc) 정렬을 인덱스로 전부 커버한다. 이전엔 이 조회를
// 지원하는 인덱스가 전혀 없어 COLLSCAN + blocking in-memory SORT로 떨어졌다.
userDocumentSchema.index({ createdAt: -1, _id: -1 });

// 관리자 전역 사용자 목록의 역할 필터 조회 전용.
userDocumentSchema.index({ role: 1, createdAt: -1, _id: -1 });

// 관리자 전역 사용자 목록의 탈퇴 여부(status) 필터 전용 — role과 status를 동시에
// 거는 조합까지 커버한다(role만 걸리는 조회는 위 index가 이미 커버).
userDocumentSchema.index({ deletedAt: 1, createdAt: -1, _id: -1 });
userDocumentSchema.index({ role: 1, deletedAt: 1, createdAt: -1, _id: -1 });

// HMR 시 중복 등록을 막고 쿼리 오버로드가 충돌하지 않도록 기존 모델의 타입을 명시한다.
const UserModel =
  (mongoose.models.User as Model<UserDocument>) ||
  mongoose.model<UserDocument>("User", userDocumentSchema);

export { UserModel, type UserRole, type BaseUser, type UserDocument };
