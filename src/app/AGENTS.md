# Next.js App Router 제약

## 오류와 로딩 경계

- `global-error.tsx`는 루트 레이아웃을 대체하는 Client Component다. `<html>`과 `<body>`를 직접 렌더링하고 필요한 전역 스타일(`globals.css`)과 폰트를 직접 불러온다. 루트 레이아웃의 `StoreProvider`와 `(public)/layout.tsx`·`(admin)/admin/layout.tsx`의 `Toaster`는 이 화면에 없다.
- `global-error.tsx`에서는 서버 전용 `metadata`·`generateMetadata`를 export할 수 없다. 제목은 React의 `<title>`로 지정할 수 있다.
- `loading.tsx`의 Suspense 경계는 같은 세그먼트의 `page.tsx`·`not-found.tsx`와 하위 레이아웃을 감싼다. 같은 세그먼트의 `layout.tsx`·`template.tsx`·`error.tsx`는 경계 밖이다. 레이아웃에서 `cookies()`·`headers()` 등 요청별 데이터를 기다리면 이 fallback이 표시되지 않고 탐색이 지연될 수 있다.

## 메타데이터

- 세그먼트별 metadata는 루트부터 얕게 병합된다. 하위에서 `openGraph`나 `twitter`를 정의하면 해당 객체 전체가 대체된다.
- `generateMetadata`와 페이지의 동일한 GET `fetch` 요청은 렌더링 중 자동으로 메모이제이션된다. DB 직접 조회에는 이 최적화가 적용되지 않는다. React `cache()`로 감싼 함수를 공유하면 같은 렌더링에서 중복 조회를 줄일 수 있다.

## Route Handler

- `route.ts`는 HTTP 메서드 이름으로 핸들러를 named export한다. 지원하는 이름은 `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`다. 각 핸들러는 `Response` 또는 `NextResponse`를 반환해야 한다.
- 동적 세그먼트의 `params`는 Promise다. `next typegen`으로 생성한 전역 타입 `RouteContext<'/api/mobile-invitations/[orderId]'>`을 핸들러의 두 번째 인자에 지정하면 `await ctx.params`에서 경로별 타입을 얻는다. `next/headers`의 `cookies()`와 `headers()`도 비동기이므로 각각 `await`한다.
- 기본적으로 응답은 캐시되지 않는다. `GET`만 `export const dynamic = "force-static"` 등으로 캐시를 켤 수 있다. 같은 파일의 다른 메서드에는 적용되지 않는다.
- `updateTag()`는 Server Action 전용이다. Route Handler에서 캐시를 무효화할 때는 `revalidateTag()` 또는 `revalidatePath()`를 쓴다.

## `export default` 예외 목록

[ADR-0006](../../docs/decisions/0006-named-exports-over-default.md)에 따라 Next.js가 기본 내보내기를 요구하는 파일만 허용한다.

- 화면과 경계 — `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `global-error.tsx`, `not-found.tsx`, `global-not-found.tsx`, `template.tsx`, `default.tsx`, `forbidden.tsx`, `unauthorized.tsx`
- 이미지 생성 — `icon.tsx`·`apple-icon.tsx`와 각각의 숫자 접미사 변형, `opengraph-image.tsx`, `twitter-image.tsx`
- 메타데이터 — `manifest.ts`, `robots.ts`, `sitemap.ts`

`proxy.ts`는 named export인 `proxy`도 지원하므로 예외에 포함되지 않는다.
