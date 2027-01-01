// @vitest-environment node
import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { encrypt } from "@/server/data/jwt/encrypt";
import { proxy } from "./proxy";

const buildRequest = (path: string, token?: string) => {
  const headers: Record<string, string> = {};
  if (token) headers.cookie = `token=${token}`;
  return new NextRequest(new URL(`http://localhost${path}`), { headers });
};

const isNext = (res: Response) => res.headers.get("x-middleware-next") === "1";
const redirectsTo = (res: Response, path: string) => {
  const location = res.headers.get("location");
  return location !== null && new URL(location).pathname === path;
};

describe("proxy", () => {
  describe("protected path", () => {
    it("token 쿠키가 없으면 /login으로 리다이렉트한다", async () => {
      const res = await proxy(buildRequest("/my-orders"));

      expect(redirectsTo(res, "/login")).toBe(true);
    });

    it.each(["/my-invitations/order-1", "/my-invitations/order-1/preview"])(
      "token 쿠키가 없으면 %s를 열지 않고 /login으로 리다이렉트한다",
      async (path) => {
        const res = await proxy(buildRequest(path));

        expect(redirectsTo(res, "/login")).toBe(true);
      },
    );

    it("token이 유효하면 통과시킨다", async () => {
      const token = await encrypt({
        id: "user-1",
        role: "USER",
        type: "REFRESH",
      });

      const res = await proxy(buildRequest("/my-orders", token));

      expect(isNext(res)).toBe(true);
    });

    it("token 형식이 잘못됐으면 /login으로 리다이렉트한다", async () => {
      const res = await proxy(buildRequest("/my-profile", "invalid-token"));

      expect(redirectsTo(res, "/login")).toBe(true);
    });
  });

  describe("admin 라우트", () => {
    it("/admin 진입점도 인증 없이 접근할 수 없다", async () => {
      const res = await proxy(buildRequest("/admin"));

      expect(redirectsTo(res, "/login")).toBe(true);
    });

    it("token이 없으면 /login으로 리다이렉트한다", async () => {
      const res = await proxy(buildRequest("/admin"));

      expect(redirectsTo(res, "/login")).toBe(true);
    });

    it("role이 ADMIN이 아니면 /로 리다이렉트한다", async () => {
      const token = await encrypt({
        id: "user-1",
        role: "USER",
        type: "REFRESH",
      });

      const res = await proxy(buildRequest("/admin", token));

      expect(redirectsTo(res, "/")).toBe(true);
    });

    it("role이 ADMIN이면 통과시킨다", async () => {
      const token = await encrypt({
        id: "admin-1",
        role: "ADMIN",
        type: "REFRESH",
      });

      const res = await proxy(buildRequest("/admin", token));

      expect(isNext(res)).toBe(true);
    });
  });

  describe("결제 라우트", () => {
    it("결제 성공 콜백도 인증 없이 접근할 수 없다", async () => {
      const res = await proxy(buildRequest("/payment/success"));

      expect(redirectsTo(res, "/login")).toBe(true);
    });

    it.each([
      { label: "token이 없으면", token: undefined },
      { label: "token 형식이 잘못됐으면", token: "invalid-token" },
    ])("$label 상품 ID를 남긴 채 로그인으로 보낸다", async ({ token }) => {
      const res = await proxy(
        buildRequest("/payment?productId=product-1", token),
      );

      expect(res.headers.get("location")).toBe(
        "http://localhost/login?productId=product-1",
      );
    });

    it("상품 ID가 없으면 쿼리 없이 로그인으로 보낸다", async () => {
      const res = await proxy(buildRequest("/payment"));

      expect(res.headers.get("location")).toBe("http://localhost/login");
    });

    // 로그인 쿠키가 sameSite: "strict"라 결제사에서 돌아오는 첫 요청에는 실리지 않는다.
    it("token이 없어도 결제 결과 화면은 통과시킨다", async () => {
      const res = await proxy(
        buildRequest("/payment/result?paymentId=ORDER-1"),
      );

      expect(isNext(res)).toBe(true);
    });

    it("token이 유효해도 결제 결과 화면은 통과시킨다", async () => {
      const token = await encrypt({
        id: "user-1",
        role: "USER",
        type: "REFRESH",
      });

      const res = await proxy(
        buildRequest("/payment/result?paymentId=ORDER-1", token),
      );

      expect(isNext(res)).toBe(true);
    });

    it("token 형식이 잘못됐어도 결제 결과 화면은 통과시킨다", async () => {
      const res = await proxy(
        buildRequest("/payment/result?paymentId=ORDER-1", "invalid-token"),
      );

      expect(isNext(res)).toBe(true);
    });

    it.each(["/payment/result/other", "/payment/results"])(
      "token이 없으면 결제 결과 화면이 아닌 %s는 로그인으로 보낸다",
      async (path) => {
        const res = await proxy(buildRequest(path));

        expect(redirectsTo(res, "/login")).toBe(true);
      },
    );
  });

  describe("/login", () => {
    it("entry 쿠키 없이도 통과시킨다(entry 게이트 폐기)", async () => {
      const res = await proxy(buildRequest("/login"));

      expect(isNext(res)).toBe(true);
    });

    it("이미 로그인한 유저는 /로 리다이렉트한다", async () => {
      const token = await encrypt({
        id: "user-1",
        role: "USER",
        type: "REFRESH",
      });

      const res = await proxy(buildRequest("/login", token));

      expect(redirectsTo(res, "/")).toBe(true);
    });

    it("형식이 잘못된 token 쿠키가 있으면 지우고 통과시킨다", async () => {
      const res = await proxy(buildRequest("/login", "invalid-token"));

      expect(isNext(res)).toBe(true);
      expect(res.headers.get("set-cookie")).toMatch(/^token=;/);
    });
  });

  describe("/change-password", () => {
    it("t 파라미터가 없으면 /로 리다이렉트한다", async () => {
      const res = await proxy(buildRequest("/change-password"));

      expect(redirectsTo(res, "/")).toBe(true);
    });

    it("t 파라미터가 있으면 통과시킨다", async () => {
      const res = await proxy(buildRequest("/change-password?t=abc"));

      expect(isNext(res)).toBe(true);
    });
  });
});
