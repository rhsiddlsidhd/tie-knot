# 데이터 흐름과 접근 제어

## 조회 경로

서버 렌더링에 필요한 데이터는 Server Component에서 DAL을 직접 호출해 얻는다. 관리자 목록 페이지는 `searchParams`를 [resolveOffsetListRequest](../../src/lib/offset-list-query.ts)로 해석해 SWR 키와 조회 조건을 함께 만들고, 조회한 목록을 그 키의 `SWRConfig` `fallback`으로 넘긴다. 브라우저도 같은 함수로 키를 만들므로 조건이 있는 주소도 서버가 목록까지 그린다. 키가 어긋나면 서버 렌더링에서 `suspense` 조회가 오류를 던진다. 조회할 수 없는 조건이면 조건 없는 목록으로 보낸다. 같은 키의 SWR 캐시가 이미 있으면 그 값이 먼저 보이고, 어느 쪽이든 마운트 후 재조회로 바로잡힌다.
표 안에서 페이지를 이동하거나 검색·정렬을 바꾸면 [useOffsetListQuery](../../src/client/hooks/useOffsetListQuery.ts)가 URL을 갱신하고 새 SWR 키를 만든다. 서버 페이지는 다시 실행되지 않고 [useOffsetTableList](../../src/client/hooks/useOffsetTableList.ts)가 [fetcher](../../src/client/fetcher.ts)로 목록 API를 호출한다. 응답이 올 때까지는 이전 행과 페이지 버튼을 유지하고 행의 조작을 막는다. Next.js는 바뀐 URL을 microtask에서 반영해 호출한 쪽의 transition에 포함하지 않으므로, 이전 행은 transition이 아니라 SWR의 `keepPreviousData`로 유지한다. 오류 뒤 다시 시도할 때처럼 보여줄 목록이 없는 조회만 Suspense fallback을 표시한다. 필터와 검색창은 Suspense와 Error Boundary 바깥에 있어 표가 로딩이나 오류 상태여도 유지된다.

공개 상품 목록의 세 화면(전체, 대분류, 소분류)은 600초 ISR이며 주소 26개를 모두 빌드할 때 만든다. 서버가 분류와 소분류를 적용해 첫 페이지를 그리고, 검색어(분류 화면만)·정렬·가격대만 브라우저가 주소에서 읽어 조회한다. [useProductListQuery](<../../src/app/(public)/products/_hooks/useProductListQuery.ts>)가 세 조건을 URL에서 읽고 바꾸며, [useProductList](<../../src/app/(public)/products/_hooks/useProductList.ts>)가 조건이 있을 때만 첫 페이지부터 API로 조회한다. 목록은 화면을 열 때마다 새 SWR 캐시로 시작한다. 전역 캐시를 쓰면 다시 열었을 때 서버가 준 첫 페이지 대신 이전 목록이 보이기 때문이다. 주소의 조건을 읽는 부분은 `Suspense`로 감싸고 `fallback`에는 조건 없는 첫 페이지를 넣는다. `[category]`에 `loading.tsx`를 두면 `notFound()`가 그 `Suspense` 안에서 처리돼 틀린 주소도 200으로 응답하므로 두지 않는다. `dynamicParams = false`는 재검증한 뒤 정상 주소가 404가 되므로 쓰지 않는다.

[상품 검색](<../../src/app/(public)/products/search/_components/ProductSearch.tsx>)은 데이터를 조회하지 않는 정적 화면이다. 목록과 같은 훅으로 주소의 조건을 읽고, 검색어가 있을 때만 분류 없이 같은 API로 조회한다. 전체 상품 화면에는 검색창 대신 이 화면으로 가는 링크를 두고 주소의 `q`를 무시한다.

상품 상세는 요청마다 다른 값을 읽지 않는 ISR 화면이다. 빌드할 때는 만들지 않고, 첫 방문 때 만든 HTML을 600초 동안 재사용한다. 서버는 최신순 첫 리뷰까지만 그리고, 정렬과 더보기는 [useReviewList](<../../src/app/(public)/products/[category]/[id]/_hooks/useReviewList.ts>)가 URL의 `sort`를 읽어 [리뷰 API](../../src/app/api/products/[id]/reviews/route.ts)로 조회한다. HTML을 만들 때는 URL의 조건을 알 수 없으므로 이 부분을 `Suspense`로 감싸고 `fallback`에 첫 리뷰를 넣는다. 리뷰는 화면을 열 때마다 새 SWR 캐시로 시작한다. 전역 캐시를 쓰면 다시 열었을 때 서버가 준 첫 리뷰 대신 이전 리뷰가 보이기 때문이다.

상품의 좋아요 여부처럼 회원마다 다른 값은 상품 조회에 넣지 않는다. [ProductLikeBadge](<../../src/app/(public)/products/[category]/[id]/_components/ProductLikeBadge.tsx>)가 로그인을 확인한 뒤 [좋아요 여부 API](../../src/app/api/products/[id]/like/route.ts)를 브라우저에서 호출한다. SWR 키에 회원 ID를 넣어 이전 회원의 값이 보이지 않게 하고, 상태를 알 수 없는 동안에는 버튼을 막는다.

## DB와 외부 연동

[DB 연결](../../src/server/db/connect.ts)과 [주문 모델](../../src/server/db/order.ts) 등 저장 모델은 `src/server/db/`에 둔다.
페이지와 Route Handler는 `src/server/data/`를 거쳐 DB와 외부 서비스에 접근한다. 예를 들어 [은행 목록 API](../../src/app/api/banks/route.ts)는 [listBanks](../../src/server/data/bank.ts)를 호출한다.
외부 서비스 호출은 `src/server/integrations/`에서 서비스별로 관리한다. 예를 들어 [업로드 DAL](../../src/server/data/upload.ts)이 로그인과 입력을 확인한 뒤 [Cloudinary 서명](../../src/server/integrations/cloudinary/sign-upload-request.ts)을 요청한다.

## 변경 후 캐시 갱신

서버 렌더링 결과와 브라우저 목록이 모두 바뀌면 Server Action은 관련 경로를 재검증하고 목록은 성공 후 현재 SWR 키의 `mutate()`를 호출한다. 서버 재검증만으로는 SWR 캐시가 갱신되지 않는다. SWR 캐시가 채워진 뒤에는 `fallback`이 바뀌어도 화면에 반영되지 않으므로 목록 갱신에 `router.refresh()`를 쓰지 않는다.
관리자 등록·수정 화면처럼 저장한 뒤 목록 화면으로 이동하면 현재 SWR 키가 없으므로 [clearListCache](<../../src/app/(admin)/admin/_utils/clear-list-cache.ts>)로 그 목록의 캐시를 모두 비운다. SWR은 2초 안의 같은 요청을 다시 보내지 않아, 마운트 후 재조회만으로는 저장하기 전 목록이 남을 수 있다.
상품을 등록·수정·삭제·복구하거나 상태를 바꾸면 `revalidatePath("/(public)/products", "layout")`로 `/products` 아래 전체를 재검증한다. 분류를 바꾸면 이전 주소와 새 주소가 모두 대상이고, 상세는 분류가 틀린 주소로도 열려 주소를 하나씩 적으면 빠지기 때문이다. 리뷰를 등록·수정·삭제하면 `revalidatePath("/(public)/products/[category]/[id]", "page")`로 모든 상품 상세를 재검증한다. 이렇게 라우트 패턴이나 `layout`으로 부를 때는 라우트 그룹 `(public)`을 빼면 오류 없이 아무것도 재검증되지 않는다.
[공개 초대장 조회](../../src/server/data/mobile-invitation.ts)는 공개 키별로 캐시하므로 [저장](../../src/server/actions/save-mobile-invitation-action.ts)과 [발행 상태 변경](../../src/server/actions/set-mobile-invitation-status-action.ts) 양쪽에서 해당 키의 태그를 만료시킨다.
[좋아요 변경](../../src/server/actions/toggle-product-like-action.ts)은 경로를 재검증하지 않는다. 버튼은 SWR의 `mutate()`로 갱신하고, 상품 목록의 좋아요 수는 목록을 다시 렌더링할 때 반영된다.

## 권한 경계

[Proxy](../../src/proxy.ts)는 토큰 발급 후의 사용자 삭제나 역할 변경을 알 수 없다. 보호된 페이지는 [인증 DAL](../../src/server/data/auth.ts)을 통해 DB의 현재 사용자와 역할을 확인한다.
Proxy는 결제 결과 화면(`/payment/result`)만 로그인 확인 없이 통과시킨다. 로그인 쿠키가 `sameSite: "strict"`라 결제사에서 돌아오는 첫 요청에는 실리지 않기 때문이다. 이 화면은 사용자 데이터 없이 정적으로 만들고, 로그인과 주문 소유권은 [결제 확인 Action](../../src/server/actions/complete-payment-action.ts)이 호출하는 [결제 DAL](../../src/server/data/payment.ts)에서 확인한다.
API와 Server Action은 페이지를 거치지 않고 호출할 수 있으므로 각 요청에서 독립적으로 권한을 확인해야 한다. 데이터 접근 계층(DAL)에서는 호출 경로와 관계없이 해당 데이터에 대한 권한을 확인해야 한다.
예를 들어 관리자 주문 페이지가 `verifySession("ADMIN")`으로 표를 표시해도 표가 따로 호출하는 [주문 목록 API](../../src/app/api/admin/orders/route.ts)는 `requireAdmin()`으로 다시 검사한다.

## 오류가 화면에 도달하는 경로

- 두 경로의 실패 응답은 `error: { status, message, errors? }`로 같다. [toErrorPayload](../../src/domain/error.ts)가 `AppError`를 이 모양으로 바꾸고, 내부 오류와 알 수 없는 오류의 원문은 공통 문구로 가린다. `errors`는 입력 이름별 오류 문구다.
- Server Action에서 [actionError](../../src/server/http/response.ts)가 반환한 실패 결과를 폼이 `useActionState`로 받아 메시지와 필드 오류를 표시한다.
- HTTP API에서 [routeError](../../src/server/http/response.ts)가 반환한 JSON 응답의 `error`를 `fetcher`가 던지면 목록의 [ListErrorBoundary](<../../src/app/(admin)/admin/_components/ListErrorBoundary.tsx>)가 받아 인라인 메시지와 다시 시도 버튼으로 표시한다. 네트워크 오류처럼 서버 응답이 없는 실패도 여기서 `toErrorPayload`를 거친다. 서버 조회가 실패하면 `error.tsx`가 받는다.
