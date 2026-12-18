# src/actions

> Last updated: 2026-08-19

## Overview

Client Component가 Server Action을 `useActionState`나 form `action`에 직접 넘기면 Next.js가 함수 참조를 RPC로 변환해 서버에서 실행한다(`docs/architecture/README.md` 참고).

## Critical Convention

- Server Action 파일에 `"use server"` 지시어 없이 서버 전용 함수를 export하지 않는다 — 이 지시어가 파일(또는 함수) 최상단에 있어야 React/Next가 해당 함수를 Server Action으로 인식한다.
- `redirect()`를 try/catch 블록 안에서 호출하지 않는다 — 공식 문서: `redirect`는 내부적으로 에러를 throw해 동작하므로 반드시 try/catch 밖에서 호출해야 한다. try 안에서 호출하면 catch가 리다이렉트 신호를 삼켜 리다이렉트가 동작하지 않는다.
- **예상 가능한 실패는 반환값으로 표현한다.** 입력 검증 실패는 Action에서 직접 반환하고, 서비스 호출 중 발생한 예외는 `catch`에서 `actionError(e)`로 변환한다.
  - `actionError`의 반환값은 `{ success: false, error }`다. 오류 변환과 민감 메시지 처리 과정은 `docs/architecture/README.md` 3절을 참고한다.
- 클라이언트가 넘긴 값을 소유권 판단 없이 그대로 DB 조회/수정 조건으로 쓰지 않는다 — 리소스 참조(ID)와 변경 내용만 클라이언트에서 받고, 소유자/권한은 세션에서 다시 조회해 대조한다. zod 등 스키마 검증은 값의 "형태"만 보장할 뿐 소유권을 보장하지 않는다.
- DB 레코드를 그대로 반환값으로 넘기지 않는다 — Server Action의 리턴값은 클라이언트로 직렬화되므로, UI가 실제로 쓰는 필드만 추려 반환한다.
- mutation 이후 관련 캐시를 갱신하지 않고 끝내지 않는다 — Server Action 안에서는 즉시 반영(read-your-own-writes)이 필요하면 `updateTag`를, 오리진이 Route Handler 등 Server Action 바깥이면 `revalidateTag`/`revalidatePath`를 쓴다(`updateTag`는 Server Action 밖에서 호출하면 에러가 던져진다).
- Client Component에서 직접 호출할 Server Action을 컴포넌트 파일 안에 인라인으로 정의하지 않는다 — Client Component는 `"use server"`가 선언된 별도 파일의 export만 import해 호출할 수 있다(인라인 함수 레벨 `"use server"`는 Server Component 전용).
- `useActionState`로 연결되는 액션의 인자 순서를 `(prevState, formData)` 밖으로 바꾸지 않는다 — 이 훅의 계약이 이 순서를 요구한다.

## References

즉시 로드(`@import`) 아님 — 트리거 열 키워드에 해당하는 작업일 때만 해당 문서를 읽는다.

| 문서        | 위치      | 트리거                               | 요약                                   |
| ----------- | --------- | ------------------------------------ | -------------------------------------- |
| `AGENTS.md` | `src/`    | Proxy/인증·인가 검증 규칙 확인 시    | Proxy 의존 금지 등 인증/인가 검증 규칙 |
| `AGENTS.md` | `src/`    | 응답/에러 계약(Route/Client) 확인 시 | Server Action을 제외한 응답/에러 계약  |
| `AGENTS.md` | `src/ui/` | 클라이언트 소비 쪽 계약 확인 시      | Server Action을 제외한 응답/에러 계약  |
