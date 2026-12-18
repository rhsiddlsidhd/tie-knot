import "server-only";
import type { UserRole } from "@/core/domain/user";
import { UserModel } from "@/models/user.model";
import { dbConnect } from "@/db/connect";
import { getCookie } from "@/adapters/server/cookies/get";
import { deleteCookie } from "@/adapters/server/cookies/delete";
import { setCookie } from "@/adapters/server/cookies/set";
import { decrypt } from "@/adapters/server/jose/decrypt";
import { encrypt } from "@/adapters/server/jose/encrypt";
import { comparePasswords } from "@/adapters/server/bcrypt/hash";
import mongoose from "mongoose";
import { AppError } from "@/core/domain/error";
import type { AuthSession } from "@/core/schemas/response/auth.schema";
import { cache } from "react";
import { redirect } from "next/navigation";
import { ROUTES } from "@/core/domain/routes";

type LeanUser = {
  email: string;
  name: string;
  phone: string;
  password: string;
  role: UserRole;
  deletedAt: Date | null;
  _id: string; // MongoDB id
};

type UserQuery = { email?: string; id?: string };

type UserFilter = {
  deletedAt: null;
  email?: string;
  _id?: mongoose.Types.ObjectId;
};

const getUser = async (query: UserQuery): Promise<LeanUser | null> => {
  await dbConnect();

  const filter: UserFilter = { deletedAt: null };

  if (query.email) filter.email = query.email;
  if (query.id) {
    if (!mongoose.Types.ObjectId.isValid(query.id)) return null;
    filter._id = new mongoose.Types.ObjectId(query.id);
  }

  const user = await UserModel.findOne(filter)
    .select("_id email name phone password role deletedAt")
    .lean<LeanUser>();

  return user;
};

type AuthResult = AuthSession | null;

const getAuth = async (): Promise<AuthResult> => {
  const cookie = await getCookie("token");
  if (!cookie?.value) return null;

  // decrypt 실패(토큰 만료/변조)는 정상적인 미로그인 케이스로만 취급한다 — null.
  let payload: Awaited<ReturnType<typeof decrypt>>["payload"];
  try {
    ({ payload } = await decrypt({ token: cookie.value, type: "REFRESH" }));
  } catch {
    return null;
  }
  if (!payload.id) return null;

  // getUser 실패(DB 커넥션/타임아웃 등 인프라 예외)는 "미로그인"과 다르다 — 여기서
  // null로 삼키면 DB 장애가 로그아웃 상태로 오분류돼 유효 세션 유저가 튕기고
  // 장애 자체도 로그에 안 잡힌다. AppError(INTERNAL)로 던져 상위(requireAuth/
  // verifySession 등)가 실제 예외로 다루게 한다.
  const user = await getUser({ id: payload.id }).catch((err) => {
    throw new AppError(
      "INTERNAL",
      err instanceof Error ? err.message : "세션 확인에 실패했습니다.",
    );
  });
  if (!user) return null;

  return { role: user.role, email: user.email, userId: user._id.toString() };
};

// 인증이 반드시 필요한 Route Handler/Server Action에서 호출한다 — 세션이 없으면 UNAUTHENTICATED를 throw한다.
// HTTP status(401)로의 번역은 route.ts 경계(`boundary.ts`)가 담당한다.
const requireAuth = async (): Promise<AuthSession> => {
  const session = await getAuth();
  if (!session) {
    throw new AppError("UNAUTHENTICATED", "인증이 필요합니다.");
  }
  return session;
};

const requireAdmin = async (): Promise<AuthSession> => {
  const session = await requireAuth();
  if (session.role !== "ADMIN") {
    throw new AppError("FORBIDDEN", "관리자 권한이 필요합니다.");
  }
  return session;
};

/**
 * 로그아웃 처리를 위해 서버의 인증 토큰 쿠키를 삭제합니다.
 */

const logoutService = async () => {
  await deleteCookie("token");
};

const clearUserEmailCookieService = async () => {
  await deleteCookie("userEmail");
};

const loginUserService = async ({
  email,
  password,
  remember,
}: {
  email: string;
  password: string;
  remember: boolean;
}): Promise<AuthSession> => {
  const user = await getUser({ email });
  if (!user || !(await comparePasswords(password, user.password))) {
    throw new AppError(
      "UNAUTHENTICATED",
      "이메일 또는 비밀번호가 일치하지 않습니다.",
    );
  }

  // 매번 DB에서 사용자를 확인하므로 access 토큰을 추가해도 DB 왕복은 줄지 않는다.
  // 단일 쿠키로 발급·검증을 단순화하는 대신 짧은 access 토큰 만료로 탈취 피해 시간을 제한하는 이점은 포기했다.
  const refreshJWT = await encrypt({
    id: user._id.toString(),
    role: user.role,
    type: "REFRESH",
  });
  await setCookie({ name: "token", value: refreshJWT, remember });

  return { role: user.role, email: user.email, userId: user._id.toString() };
};

// page.tsx(Server Component render) 전용 라우팅 게이트 — requireAuth()(throw)와 달리
// 실패를 곧바로 redirect로 처리한다. 인증 확인이 role 확인보다 먼저 와야 한다 — 순서를
// 바꾸면 미인증 유저가 role-mismatch(/)로 오분류돼 재로그인 유도(/login)를 못 받는다.
// 같은 렌더 패스에서 인자가 같은 verifySession 호출끼리만 결과를 공유한다.
// requireAuth가 직접 호출하는 getAuth는 캐시되지 않는다.
const verifySession = cache(
  async (requiredRole?: UserRole): Promise<AuthSession> => {
    const session = await getAuth();
    if (!session) {
      redirect(ROUTES.login);
    }
    if (requiredRole && session.role !== requiredRole) {
      redirect(ROUTES.home);
    }
    return session;
  },
);

export {
  getUser,
  getAuth,
  requireAuth,
  requireAdmin,
  logoutService,
  clearUserEmailCookieService,
  loginUserService,
  verifySession,
  type LeanUser,
  type AuthResult,
};
