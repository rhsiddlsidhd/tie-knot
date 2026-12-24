import mongoose from "mongoose";
import { vi } from "vitest";

import { getCookie } from "@/server/data/cookie";
import { encrypt } from "@/server/data/jwt/encrypt";
import { UserModel } from "@/server/db/user";
import { buildUserDocumentInput } from "../factories/user";

// 인가 함수는 대체하지 않고 세션 쿠키만 제공한다.
// 쓰는 테스트에서 "@/server/data/cookie"의 getCookie를 vi.fn()으로 대체해야 한다.
const signIn = async ({
  role = "USER",
  userId = new mongoose.Types.ObjectId().toString(),
}: { role?: "ADMIN" | "USER"; userId?: string } = {}) => {
  if (!(await UserModel.exists({ _id: userId })))
    await UserModel.create({
      ...buildUserDocumentInput({ name: "세션 사용자", role }),
      _id: userId,
    });
  const token = await encrypt({ id: userId, role, type: "REFRESH" });
  vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });
  return userId;
};

const signOut = () => {
  vi.mocked(getCookie).mockResolvedValue(undefined);
};

export { signIn, signOut };
