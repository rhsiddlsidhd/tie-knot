# 페이지 접근 제어

보호된 화면에서는 Proxy가 쿠키를 먼저 검사하고 `page.tsx`가 DB의 사용자 정보로 접근 여부를 결정한다. 화면을 거치지 않고 호출할 수 있는 API와 Server Action은 페이지의 인증 결과에 의존할 수 없다. 데이터 접근 시점에 권한을 확인하는 위치는 조회 경로에 따라 다르다.

## Proxy

[Proxy](../../src/proxy.ts)는 보호 경로에서 `token` 쿠키에 담긴 JWT의 서명과 만료 시각을 검사한다. 쿠키의 존재만 확인하면 만료나 변조를 걸러낼 수 없다. 관리자 경로에서는 토큰의 역할도 확인한다. 이 단계에서는 DB를 조회하지 않으므로 발급 후 사용자가 삭제되거나 역할이 바뀌었는지 알 수 없다.

로그인하지 않은 사용자는 `/login`에 바로 접근할 수 있다. 유효한 토큰이 있으면 Proxy가 인증 화면에서 홈으로 보내므로 로그인 화면 진입을 위한 별도 `entry` 쿠키는 폐지했다. `ENTRY` JWT는 비밀번호 재설정 이메일 링크 인증에 쓰인다.

## Page-level DAL 게이트

[인증 서비스](../../src/services/auth.ts)의 `verifySession()`은 페이지마다 반복되던 세션 검사를 한 곳에서 처리한다. `getAuth()`가 쿠키를 검증하고 `getUser()`로 삭제되지 않은 사용자의 현재 역할을 조회한다. DB 조회 실패는 내부 오류로 전파한다. 이를 세션 부재로 처리하면 DB 장애 때 유효한 사용자까지 로그인 화면으로 돌아간다.

React `cache()`는 같은 서버 렌더링 중 **동일한 인자로 호출한 `verifySession`**의 결과만 공유한다. `verifySession()`과 `verifySession("ADMIN")`은 별개다. `getAuth()`에는 캐시가 없어 `requireAuth()`나 이를 호출하는 `requireAdmin()`은 페이지의 조회 결과를 재사용하지 않는다.

## Redirect 목적지

Proxy와 페이지는 먼저 인증 여부를 확인한 뒤 역할을 확인한다. 순서를 바꾸면 세션이 없어 역할도 없는 사용자를 권한 부족으로 처리할 수 있다.

- 세션이 없거나 만료되면 `/login`으로 보낸다. 로그인하면 다시 접근할 수 있다.
- 로그인했지만 관리자 권한이 없으면 `/`으로 보낸다. 같은 계정으로 다시 로그인해도 권한은 바뀌지 않는다.

API와 Action에서 쓰는 `requireAuth()`와 `requireAdmin()`은 실패를 `AppError`로 전달한다. [오류 변환과 클라이언트 전달](../architecture/README.md#3-오류-변환과-클라이언트-전달)에서 응답 형태를 확인할 수 있다.

## 데이터 접근 시 권한 확인

- **관리자 주문 목록**은 `verifySession("ADMIN")`을 통과한 페이지가 `AdminOrdersTable`을 렌더링한다. 표가 별도로 호출하는 [주문 목록 API](../../src/app/api/admin/orders/route.ts)는 `requireAdmin()`을 거친 뒤 `getAdminOrdersPageService`를 호출한다.
- **관리자 대시보드**는 페이지가 `verifySession("ADMIN")`을 호출한 뒤 통계를 직접 조회한다. [getDashboardStatsService](../../src/services/dashboard.ts) 자체에는 관리자 검사가 없으므로 다른 진입점에서 호출하면 페이지의 보호를 받지 못한다.
- **내 주문 상세**는 페이지가 세션에서 얻은 사용자 ID와 경로의 주문 ID를 [getOwnedOrderDetail](../../src/services/order.ts)에 전달한다. 서비스가 주문 소유자를 대조하므로 로그인만으로 다른 사용자의 주문을 볼 수 없다.

## 인증 토큰

세션은 `token`이라는 httpOnly 쿠키 하나에 JWT를 담아 관리한다(PR #59). 과거 access 토큰도 검증할 때마다 DB에서 사용자를 조회했기 때문에 짧은 토큰으로 DB 왕복을 줄이는 이점이 없었다. 단일 쿠키로 바꾸면서 발급·삭제·검증 경로가 단순해졌다. 로그아웃 시에는 `logoutService`가 이 쿠키를 삭제한다.

짧은 access 토큰의 만료로 탈취 피해 시간을 줄이는 이점은 포기했다. 세션 JWT의 유효 기간은 7일이다. 로그인 유지 옵션을 선택하면 [쿠키 보관 기간](../../src/adapters/server/cookies/set.ts)은 최대 7일이다.

Server Component 렌더링 중에는 쿠키를 쓸 수 없다. `getAuth()`는 쿠키를 갱신하거나 재발급하지 않고 읽기와 DB 조회만 수행하므로 페이지의 `verifySession()`에서도 사용할 수 있다.
