# AGENTS.md — src/ui/

> Last updated: 2026-08-26

## Key Files

| File         | Purpose                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| `fetcher.ts` | `useSWR` 전용 — `src/boundary.ts` route 응답 envelope 파싱, 실패 시 `ErrorPayload`로 정규화해서 throw |

## Critical Convention

- **Server Action 호출에는 `fetcher`를 쓰지 않는다.** 폼에서 `actionError`가 반환한 오류는 `useActionState` 결과의 `error`에 담긴다.
  - `fetcher`가 던지는 `body.error`와 `actionError`의 `error`는 같은 `ErrorPayload`다. 전달 경로는 `docs/architecture/README.md` 3절을 참고한다.
- `fetcher` 밖에서 client-side fetch를 직접 만들지 않는다 — envelope 파싱/에러 정규화가 `fetcher`에 집중돼있으므로 우회하면 각자 다른 파싱 로직을 재구현하게 된다. Cloudinary 위젯의 서명 요청 예외는 `docs/architecture/README.md` 4절을 참고한다.
- DB 드라이버나 `next/headers` 같은 서버 전용 API를 브라우저에서 실행하지 않는다.

## References

즉시 로드(`@import`) 아님 — 트리거 열 키워드에 해당하는 작업일 때만 해당 문서를 읽는다.

| 문서        | 위치           | 트리거                                         | 요약                     |
| ----------- | -------------- | ---------------------------------------------- | ------------------------ |
| `AGENTS.md` | `src/`         | Route Handler 응답 계약(`boundary.ts`) 확인 시 | 성공/에러 응답 빌더 계약 |
| `AGENTS.md` | `src/actions/` | 이 계약에서 제외된 Server Actions 확인 시      | Server Action 리턴 계약  |
| `AGENTS.md` | `src/app/api/` | 이 계약을 쓰는 Route Handlers 확인 시          | Route Handler 컨벤션     |
