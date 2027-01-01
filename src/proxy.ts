import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decrypt } from "@/server/data/jwt/decrypt";
import { ROUTES } from "@/domain/route";

/**
 * 특정 도메인 접속 시 권한 체크
 * Auth && User
 */

const proxy = async (request: NextRequest) => {
  const { pathname } = request.nextUrl;

  // 로그인 쿠키가 sameSite: "strict"라 결제사에서 돌아오는 첫 요청에는 실리지 않는다.
  // 로그인 여부와 관계없이 화면을 열고, 권한은 completePaymentAction이 확인한다.
  if (pathname === ROUTES.payment.result) return NextResponse.next();

  const tokenCookie = request.cookies.get("token");

  const protectedPaths = [
    ROUTES.myOrders.root,
    ROUTES.myInvitations.root,
    ROUTES.profile,
    ROUTES.payment.root,
  ];
  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
  const isAdmin = pathname.startsWith("/admin");

  if (isProtected || isAdmin) {
    // 로그인한 뒤 주문하던 상품으로 돌아올 수 있게 상품 ID를 함께 넘긴다.
    const productId =
      pathname === ROUTES.payment.root
        ? request.nextUrl.searchParams.get("productId")
        : null;
    const loginPath = productId
      ? ROUTES.loginForCheckout(productId)
      : ROUTES.login;

    if (!tokenCookie?.value) {
      return NextResponse.redirect(new URL(loginPath, request.url));
    }

    try {
      const { payload } = await decrypt({
        token: tokenCookie.value,
        type: "REFRESH",
      });

      if (isAdmin && payload.role !== "ADMIN") {
        return NextResponse.redirect(new URL(ROUTES.home, request.url));
      }

      return NextResponse.next();
    } catch (e) {
      console.error("Proxy error:", e);
      return NextResponse.redirect(new URL(loginPath, request.url));
    }
  }

  // 이미 로그인한 유저는 auth 페이지 접근 불가 — 단, 토큰이 유효할 때만
  if (tokenCookie?.value) {
    try {
      await decrypt({ token: tokenCookie.value, type: "REFRESH" });
      return NextResponse.redirect(new URL(ROUTES.home, request.url));
    } catch (e) {
      console.error("Proxy error:", e);
      const response = NextResponse.next();
      response.cookies.delete("token");
      return response;
    }
  }

  if (pathname === ROUTES.changePw && !request.nextUrl.searchParams.get("t")) {
    return NextResponse.redirect(new URL(ROUTES.home, request.url));
  }

  return NextResponse.next();
};

// matcher는 Next.js가 build-time에 정적 분석한다 — 변수/상수 참조는 무시되고
// 리터럴만 인식되므로(node_modules/next/dist/docs 공식 문서) 여기는 ROUTES.*로
// 옮기지 않고 문자열 그대로 둔다.
export const config = {
  matcher: [
    "/find-id",
    "/find-password",
    "/signup",
    "/login",
    "/change-password",
    "/admin/:path*",
    "/my-orders/:path*",
    "/my-orders",
    "/my-invitations/:path*",
    "/my-profile",
    "/payment/:path*",
  ],
};

export { proxy };
