// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import mongoose from "mongoose";
import { dbConnect } from "@/db/connect";
import { buildUserDocumentInput } from "@test/support/factories/user";
import { clearCollections } from "@test/support/setup/clear-collections";
import { AppError } from "@/core/domain/error";
import { UserModel } from "@/models/user.model";
import { encrypt } from "@/adapters/server/jose/encrypt";

vi.mock("@/adapters/server/cookies/get", () => ({
  getCookie: vi.fn(),
}));
vi.mock("@/adapters/server/cookies/delete", () => ({
  deleteCookie: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/adapters/server/cookies/set", () => ({
  setCookie: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

import { getCookie } from "@/adapters/server/cookies/get";
import { deleteCookie } from "@/adapters/server/cookies/delete";
import { setCookie } from "@/adapters/server/cookies/set";
import { hashPassword } from "@/adapters/server/bcrypt/hash";
import { redirect } from "next/navigation";
import {
  getUser,
  getAuth,
  requireAuth,
  logoutService,
  verifySession,
  loginUserService,
} from "@/services/auth";

describe("auth", () => {
  beforeEach(async () => {
    await dbConnect();
    await clearCollections();
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  describe("getUser", () => {
    it("id로 존재하는 유저를 조회한다", async () => {
      const input = buildUserDocumentInput({ email: "member@example.com" });
      const saved = await UserModel.create(input);

      const result = await getUser({ id: saved._id.toString() });

      expect(result?.email).toBe("member@example.com");
    });

    it("email로 존재하는 유저를 조회한다", async () => {
      const input = buildUserDocumentInput({ name: "이영희" });
      await UserModel.create(input);

      const result = await getUser({ email: input.email });

      expect(result?.name).toBe("이영희");
    });

    it("존재하지 않는 id면 null을 리턴한다", async () => {
      const missingId = new mongoose.Types.ObjectId().toString();

      const result = await getUser({ id: missingId });

      expect(result).toBeNull();
    });

    it("id 형식이 잘못되면 null을 리턴한다", async () => {
      const result = await getUser({ id: "not-a-valid-id" });

      expect(result).toBeNull();
    });

    it("deletedAt이 non-null인 유저는 조회되지 않는다", async () => {
      const input = buildUserDocumentInput({ deletedAt: new Date() });
      await UserModel.create(input);

      const result = await getUser({ email: input.email });

      expect(result).toBeNull();
    });
  });

  describe("loginUserService", () => {
    it("비밀번호를 검증하고 refresh token 쿠키를 저장한다", async () => {
      const input = buildUserDocumentInput({
        email: "login@example.com",
        role: "USER",
        password: await hashPassword("pw1234!"),
      });
      const saved = await UserModel.create(input);

      const result = await loginUserService({
        email: input.email,
        password: "pw1234!",
        remember: true,
      });

      expect(result).toEqual({
        role: "USER",
        email: "login@example.com",
        userId: saved._id.toString(),
      });
      expect(setCookie).toHaveBeenCalledWith({
        name: "token",
        value: expect.any(String),
        remember: true,
      });
    });

    it("비밀번호가 다르면 UNAUTHENTICATED를 던진다", async () => {
      const input = buildUserDocumentInput({
        password: await hashPassword("pw1234!"),
      });
      await UserModel.create(input);

      await expect(
        loginUserService({
          email: input.email,
          password: "wrong",
          remember: false,
        }),
      ).rejects.toMatchObject({ category: "UNAUTHENTICATED" });
      expect(setCookie).not.toHaveBeenCalled();
    });
  });

  describe("getAuth", () => {
    it("token 쿠키가 없으면 null을 리턴한다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      const result = await getAuth();

      expect(result).toBeNull();
    });

    it("token 쿠키가 유효하면 DB를 재조회해 세션을 리턴한다", async () => {
      const input = buildUserDocumentInput({
        role: "ADMIN",
        email: "admin@example.com",
      });
      const saved = await UserModel.create(input);
      const token = await encrypt({
        id: saved._id.toString(),
        role: "ADMIN",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      const result = await getAuth();

      expect(result).toEqual({
        role: "ADMIN",
        email: "admin@example.com",
        userId: saved._id.toString(),
      });
    });

    it("token의 role이 DB와 다르면 DB의 role을 따른다", async () => {
      const saved = await UserModel.create(
        buildUserDocumentInput({ role: "USER" }),
      );
      const token = await encrypt({
        id: saved._id.toString(),
        role: "ADMIN",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      const result = await getAuth();

      expect(result?.role).toBe("USER");
    });

    it("token이 만료/변조됐으면 null을 리턴한다", async () => {
      vi.mocked(getCookie).mockResolvedValue({
        name: "token",
        value: "invalid-token",
      });

      const result = await getAuth();

      expect(result).toBeNull();
    });

    it("token의 유저가 DB에 없으면(탈퇴 등) null을 리턴한다", async () => {
      const missingId = new mongoose.Types.ObjectId().toString();
      const token = await encrypt({
        id: missingId,
        role: "USER",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      const result = await getAuth();

      expect(result).toBeNull();
    });

    it("유저 조회 자체가 실패하면(인프라 예외) null로 삼키지 않고 AppError(INTERNAL)를 던진다", async () => {
      const input = buildUserDocumentInput();
      const saved = await UserModel.create(input);
      const token = await encrypt({
        id: saved._id.toString(),
        role: "USER",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      const findOneSpy = vi.spyOn(UserModel, "findOne").mockReturnValue({
        select: () => ({
          lean: () => Promise.reject(new Error("connection timeout")),
        }),
      } as never);

      await expect(getAuth()).rejects.toBeInstanceOf(AppError);
      await expect(getAuth()).rejects.toMatchObject({ category: "INTERNAL" });

      findOneSpy.mockRestore();
    });
  });

  describe("requireAuth", () => {
    it("세션이 있으면 세션을 리턴한다", async () => {
      const input = buildUserDocumentInput();
      const saved = await UserModel.create(input);
      const token = await encrypt({
        id: saved._id.toString(),
        role: "USER",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      const result = await requireAuth();

      expect(result.userId).toBe(saved._id.toString());
    });

    it("세션이 없으면 AppError(UNAUTHENTICATED)를 던진다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(requireAuth()).rejects.toBeInstanceOf(AppError);
      await expect(requireAuth()).rejects.toMatchObject({
        category: "UNAUTHENTICATED",
      });
    });
  });

  describe("verifySession", () => {
    it("세션이 없으면 /login으로 redirect한다", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(verifySession()).rejects.toThrow("REDIRECT:/login");
      expect(redirect).toHaveBeenCalledWith("/login");
    });

    it("세션이 있고 role 요구가 없으면 세션을 리턴한다", async () => {
      const input = buildUserDocumentInput();
      const saved = await UserModel.create(input);
      const token = await encrypt({
        id: saved._id.toString(),
        role: "USER",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      const result = await verifySession();

      expect(result.userId).toBe(saved._id.toString());
      expect(redirect).not.toHaveBeenCalled();
    });

    it("role을 요구했는데 불일치하면 /로 redirect한다", async () => {
      const input = buildUserDocumentInput({ role: "USER" });
      const saved = await UserModel.create(input);
      const token = await encrypt({
        id: saved._id.toString(),
        role: "USER",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      await expect(verifySession("ADMIN")).rejects.toThrow("REDIRECT:/");
      expect(redirect).toHaveBeenCalledWith("/");
    });

    it("role이 일치하면 세션을 리턴한다", async () => {
      const input = buildUserDocumentInput({ role: "ADMIN" });
      const saved = await UserModel.create(input);
      const token = await encrypt({
        id: saved._id.toString(),
        role: "ADMIN",
        type: "REFRESH",
      });
      vi.mocked(getCookie).mockResolvedValue({ name: "token", value: token });

      const result = await verifySession("ADMIN");

      expect(result.userId).toBe(saved._id.toString());
      expect(redirect).not.toHaveBeenCalled();
    });

    it("세션이 없으면 role 요구 여부와 무관하게 /login으로 redirect한다(순서 고정)", async () => {
      vi.mocked(getCookie).mockResolvedValue(undefined);

      await expect(verifySession("ADMIN")).rejects.toThrow("REDIRECT:/login");
      expect(redirect).toHaveBeenCalledWith("/login");
    });
  });

  describe("logoutService", () => {
    it("token 쿠키만 삭제한다(access 쿠키 없음)", async () => {
      await logoutService();

      expect(deleteCookie).toHaveBeenCalledWith("token");
      expect(deleteCookie).toHaveBeenCalledTimes(1);
    });
  });
});
