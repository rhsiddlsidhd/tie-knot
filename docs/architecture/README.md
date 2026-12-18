# 서버와 브라우저의 데이터 흐름

## 1. 서버 조회와 브라우저 조회의 실행 경로

서버에서 화면을 그릴 때는 Server Component가 서비스를 직접 호출한다. 예를 들어 관리자 대시보드는 `verifySession("ADMIN")`으로 접근 권한을 확인하고 `getDashboardStatsService()`의 결과를 화면에 전달한다. 이 경로에는 앱 내부 HTTP 요청이나 응답 변환이 없다.

관리자 목록은 첫 조회부터 브라우저에서 실행한다. `useOffsetList`가 URL의 페이지·검색어·정렬·필터를 정규화해 SWR 키를 만들고 `fetcher`가 `GET /api/admin/*`를 호출한다. 페이지 이동은 `pushState`, 검색·정렬·필터 변경은 `replaceState`로 기록한다. 뒤로 가기로 이전 페이지를 복원할 수 있고, 목록을 조작할 때마다 서버가 화면 전체를 다시 그릴 필요가 없다.

목록 데이터와 별개로 서버에서 결정하는 화면 요소도 있다. 상품 페이지는 `searchParams.softDeleted`로 휴지통 여부를 읽어 제목과 버튼을 정한다. 기능별 상품 연결 페이지는 경로의 ID로 기능을 먼저 조회하고, 없으면 `notFound()`로 렌더링을 중단한다. 목록 API는 페이지와 별도 요청이므로 `requireAdmin()`으로 권한을 확인한다.

## 2. 데이터 변경과 캐시 갱신

폼 제출이나 상품 상태 변경 같은 화면 조작은 Server Action이 입력을 검증한 뒤 서비스에 전달한다. 같은 변경이 서버 렌더링 결과와 브라우저 목록에 모두 영향을 줄 수 있다. 두 캐시의 키와 갱신 시점은 서로 독립적이다.

- **서버 렌더링**에 영향을 주는 변경은 `revalidatePath`로 관련 경로를 재검증한다. [상품 상태 변경](../../src/actions/updateProductStatus.ts)은 상품 목록과 상세 외에 홈도 갱신한다. 마지막 판매 상품이 비공개로 바뀌면 홈에 빈 카테고리로 가는 링크가 다음 재검증까지 남을 수 있기 때문이다.
- **브라우저 목록**은 현재 SWR 키에 연결된 `mutate()`가 다시 조회한다. 예를 들어 관리자 상품 표는 행에 `onRefreshed`를 전달해 변경 성공 후 목록을 갱신한다. `revalidatePath`나 `router.refresh()`로 서버 컴포넌트(RSC)를 갱신해도 SWR에 남은 행은 그대로일 수 있다.

공개 홈과 청첩장 미리보기의 재검증 주기는 각각 600초와 300초다. 청첩장 조회 결과는 공개 키별로도 캐시되므로 저장하거나 발행 상태를 바꾸면 `updateTag`로 해당 키의 캐시를 만료시킨다.

## 3. 오류 변환과 클라이언트 전달

`AppError`는 HTTP 상태와 독립적인 `category`, `message`, 선택적인 `fieldErrors`를 담는다. 예를 들어 관리자 주문 API는 쿼리 검증에 실패하면 필드별 오류를 담은 `AppError`를 던진다. 폼 입력 검증은 서비스 호출 전에 같은 형식의 오류를 직접 반환할 수도 있다.

Action과 Route Handler가 예외를 잡아 각각 `actionError`와 `routeError`에 넘기면 두 함수가 공통으로 `toErrorPayload`를 호출한다. 이 함수는 원인을 서버에 기록하고 `INTERNAL`과 `EXTERNAL_SERVICE`의 메시지를 일반 문구로 바꾼다. 분류할 수 없는 예외도 `INTERNAL`로 처리한다. 브라우저에서 문구를 가리면 이미 원문이 네트워크를 통해 전달된 뒤다. 이 변환은 `message`에 적용되며 `fieldErrors`는 그대로 전달된다.

| 경로          | 서버가 반환하는 값                                                                                                                                | 브라우저에서 받는 값                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Server Action | `actionError(e)`가 직렬화 가능한 객체 `{ success: false, error }`를 반환한다.                                                                     | 폼은 `useActionState`의 결과에서 `error.message`와 `error.fieldErrors`를 읽는다.                                             |
| 앱 HTTP API   | 핸들러의 `catch`에서 호출한 `routeError(e)`는 `NextResponse.json`으로 `{ success: false, error }`를 본문에 담고 분류에 따라 HTTP 상태를 설정한다. | `fetcher`는 성공하면 `{ success: true, data }`에서 `data`를 반환하고, 실패하면 `body.error`를 던져 SWR의 `error`로 전달한다. |

두 경로의 `error`가 `ErrorPayload`다. HTTP 상태 변환은 `routeError`에서만 일어난다. 입력 오류는 400, 미인증은 401, 권한 부족은 403, 리소스 부재는 404, 내부 오류는 500, 외부 연동 오류는 502다.

## 4. 외부 연동에 따른 예외와 제약

- [Cloudinary 업로드 위젯](../../src/adapters/browser/cloudinary/widget.tsx)은 SDK가 요청한 시점에 서명을 콜백으로 돌려줘야 한다. 서명할 매개변수를 `POST /api/upload/signature`로 직접 보내므로 GET 전용 `fetcher`를 거치지 않는다. 응답은 앱 API와 같은 구조다.
- [PortOne 웹훅](../../src/app/api/webhooks/portone/route.ts)은 결제 서버가 브라우저와 독립적으로 호출하는 POST 진입점이다. 원문과 헤더로 서명을 검증하고 상점 ID를 대조한 뒤 결제를 동기화한다. 응답은 PortOne에 수신 여부를 알린다.
- [만료 주문 처리](../../src/app/api/cron/expired-orders/route.ts)는 Vercel Cron이 GET으로 호출하므로 조회 메서드로 주문 상태가 바뀐다. 스케줄러 전용 시크릿으로 인증한다. 한 배치 전체가 실패하면 HTTP 500을 반환하지만 개별 주문 실패는 집계에만 남아 HTTP 200일 수 있다.
- [서울 지하철 역 목록](../../src/services/subway.ts)은 인증 오류와 한도 초과도 HTTP 200으로 올 수 있다. 실패 응답이 하루 동안 재사용되는 일을 피하려고 응답 내용을 검증한 뒤 역명 목록만 `unstable_cache`에 저장한다.

## 5. 관련 ADR과 구현 진입점

- [ADR-0010](../decisions/0010-admin-offset-list.md)은 관리자 목록에서 offset과 클라이언트 조회를 선택한 이유를 기록한다. URL에서 API 응답까지는 [useOffsetList](../../src/ui/hooks/useOffsetList.ts) → [fetcher](../../src/ui/fetcher.ts) → [주문 목록 API](../../src/app/api/admin/orders/route.ts) 순으로 추적할 수 있다.
- [오류 타입](../../src/core/domain/error.ts)과 [응답 변환](../../src/boundary.ts)은 [프리미엄 기능 수정 Action](../../src/actions/updatePremiumFeature.ts)과 주문 목록 API가 공유한다.
- [페이지 접근 제어](../security/page-access-control.md)는 페이지와 API가 세션을 각각 확인하는 이유를 설명한다.
