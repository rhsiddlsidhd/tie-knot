# AGENTS.md — src/app/

> Last updated: 2026-10-01

Next.js App Router의 코딩 규칙을 다룬다. Route Handler 세부 규칙은 `src/app/api/AGENTS.md`를 따른다.

## `global-error.tsx`

루트 레이아웃 전체를 대체할 때 다음 제약이 생긴다.

- **Provider 소멸**: Provider와 Toaster도 함께 사라진다 — 렌더하는 컴포넌트는 provider 없이도 동작하는 self-contained 컴포넌트여야 한다(예: `ErrorFallback` — context 의존 없음).
- **CSS 재import 필요**: root layout이 담당하던 `globals.css` import도 같이 대체된다 — `global-error.tsx` 안에서 별도로 다시 import하지 않으면 스타일이 안 먹는다.
- **metadata 미지원**: `metadata`/`generateMetadata` export가 안 먹힌다 — Client Component 강제라서다, 필요하면 React `<title>` 컴포넌트로 대체한다(공식문서).

## Critical Conventions

- `<main>`을 중첩하지 않는다.
- 환경변수를 검증한다.
- 라우트 고유 metadata는 정적이면 `metadata`, 데이터가 필요하면 `generateMetadata`를 쓴다. 기본은 `title`(문자열, 루트 template이 접미사를 붙인다)만 정하고, 검색·공유에 의미가 있는 페이지(상품 상세 등)만 `description`과 OG를 더한다.
  - metadata 객체는 얕게 병합되므로 `openGraph`·`twitter`를 하위에서 정의하면 상위 값이 통째로 대체된다 — 정의할 거면 `siteName`·`locale` 등 공통 필드까지 다시 적는다.
  - `generateMetadata`가 `page.tsx`와 같은 데이터를 조회하면 그 조회 함수를 `cache()`로 감싸 한 렌더 패스에 한 번만 실행되게 한다(`fetch`가 아니면 자동 메모이제이션이 없다).
  - 유효하지 않은 params·없는 리소스의 `notFound()`는 `page.tsx`가 처리하고, `generateMetadata`는 `{}`를 반환한다.
  - 로그인 뒤 영역은 검색 노출 대상이 아니므로 `title`만으로 충분하다.
- `loading.tsx`는 그 세그먼트의 `page.tsx` + 중첩 `layout.tsx` + `not-found.tsx`를 Suspense로 감싸는 fallback UI다 — 같은 세그먼트의 `layout.tsx`/`template.tsx`/`error.tsx`는 감싸지 않는다(공식문서: layout이 `cookies()`/`headers()` 같은 uncached 데이터를 쓰면 그 부분엔 fallback이 안 먹고 layout 렌더가 끝날 때까지 네비게이션이 블록된다).
- **Next.js가 파일 컨벤션으로 `export default`를 요구하는 파일만 예외로 그 방식을 쓴다** — `page.tsx`/`layout.tsx`/`loading.tsx`/`error.tsx`/`global-error.tsx`/`not-found.tsx`/`global-not-found.tsx`/`template.tsx`/`default.tsx`/`forbidden.tsx`/`unauthorized.tsx`, 아이콘·소셜 이미지 생성 파일(`icon.tsx`/`apple-icon.tsx`와 숫자 접미사 변형/`opengraph-image.tsx`/`twitter-image.tsx`), 메타데이터 파일(`manifest.ts`/`robots.ts`/`sitemap.ts`)이 대상이다. `route.ts`는 반대로 `GET`/`POST` 등 메서드명 named export를 강제한다(`api/AGENTS.md`). `proxy.ts`는 default와 named `proxy`를 모두 지원하므로 강제 대상이 아니며 `src/` 공통 규칙대로 named export를 쓴다. 그 밖의 모든 파일은 named export만 쓴다 — 근거는 `docs/decisions/0006-named-exports-over-default.md`.

## References

즉시 로드(`@import`) 아님 — 트리거 열 키워드에 해당하는 작업일 때만 해당 문서를 읽는다.

| 문서        | 위치           | 트리거                                | 요약                     |
| ----------- | -------------- | ------------------------------------- | ------------------------ |
| `AGENTS.md` | `src/actions/` | Server Actions 확인 시                | Server Action 컨벤션     |
| `AGENTS.md` | `src/`         | 응답/에러 계약(Route Handler) 확인 시 | 성공/에러 응답 빌더 계약 |
| `AGENTS.md` | `src/ui/`      | 응답/에러 계약(Client fetch) 확인 시  | fetcher 계약             |
