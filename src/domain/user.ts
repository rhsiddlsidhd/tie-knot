import type { OffsetPage } from "./offset";

const USER_ROLES = ["USER", "ADMIN"] as const;
type UserRole = (typeof USER_ROLES)[number];
const USER_ROLE_LABELS = {
  USER: "일반회원",
  ADMIN: "관리자",
} satisfies Record<UserRole, string>;

// 계정 상태 — 저장 필드가 아니라 deletedAt 유무에서 계산한다.
const USER_STATUSES = ["active", "withdrawn"] as const;
type UserStatus = (typeof USER_STATUSES)[number];
const USER_STATUS_LABELS = {
  active: "활동중",
  withdrawn: "탈퇴",
} satisfies Record<UserStatus, string>;

// 관리자 전역 사용자 목록 한 행 — 비밀번호/전화번호/인증 관련 필드는 담지 않는다.
interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  role: UserRole;
  status: UserStatus;
}

const ADMIN_USER_SORT_KEYS = ["createdAt", "name"] as const;
type AdminUserSortKey = (typeof ADMIN_USER_SORT_KEYS)[number];
type AdminUserListPage = OffsetPage<AdminUserListItem>;

export {
  USER_ROLES,
  USER_ROLE_LABELS,
  USER_STATUSES,
  USER_STATUS_LABELS,
  ADMIN_USER_SORT_KEYS,
  type UserRole,
  type UserStatus,
  type AdminUserListItem,
  type AdminUserListPage,
  type AdminUserSortKey,
};
