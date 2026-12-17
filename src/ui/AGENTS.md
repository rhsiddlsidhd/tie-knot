# AGENTS.md — src/ui/

> Last updated: 2026-08-26

## Key Files

| File         | Purpose                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| `fetcher.ts` | `useSWR` 전용 — `src/boundary.ts` route 응답 envelope 파싱, 실패 시 `ErrorPayload`로 정규화해서 throw |

## Critical Convention

- **Server Action은 `fetcher` 계약 대상이 아니다.** Server Action의 실패는 `fetcher`/`boundary.ts` envelope를 거치지 않고 `useActionState` state(`ErrorPayload`)로 직접 내려온다 — `fetcher`를 Server Action 호출에 쓰지 않는다(`ErrorPayload` 타입 자체는 공유 계약이다).
  - `fetcher`가 던진 에러든 action이 리턴한 `ErrorPayload`든, 클라이언트는 서버가 준 shape을 그대로 렌더할 뿐 판단하지 않는다 — 상세 규칙(useSWR/useActionState 렌더 패턴)은 `docs/architecture/error-handling.md` §채널 C 참고.
- `fetcher` 밖에서 client-side fetch를 직접 만들지 않는다 — envelope 파싱/에러 정규화가 `fetcher`에 집중돼있으므로 우회하면 각자 다른 파싱 로직을 재구현하게 된다. GET 조회는 `useSWR`+`fetcher`, mutation은 Server Action이라 클라이언트에 그 외 fetch가 없다.
- DB 드라이버나 `next/headers` 같은 서버 전용 API를 브라우저에서 실행하지 않는다.

## References

즉시 로드(`@import`) 아님 — 트리거 열 키워드에 해당하는 작업일 때만 해당 문서를 읽는다.

| 문서        | 위치           | 트리거                                         | 요약                     |
| ----------- | -------------- | ---------------------------------------------- | ------------------------ |
| `AGENTS.md` | `src/`         | Route Handler 응답 계약(`boundary.ts`) 확인 시 | 성공/에러 응답 빌더 계약 |
| `AGENTS.md` | `src/actions/` | 이 계약에서 제외된 Server Actions 확인 시      | Server Action 리턴 계약  |
| `AGENTS.md` | `src/app/api/` | 이 계약을 쓰는 Route Handlers 확인 시          | Route Handler 컨벤션     |
