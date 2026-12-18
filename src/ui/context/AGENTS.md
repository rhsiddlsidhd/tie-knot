# AGENTS.md — src/ui/context/

> Last updated: 2026-08-26

## Critical Convention

- 새 Context 도메인을 추가할 때 `createStateContext.tsx`를 직접 복붙해 새 팩토리를 만들지 않는다 — 기존 팩토리를 import해서 쓴다(제네릭이라 도메인 무관 재사용 가능).
- reducer는 순수 함수로 작성하고 Provider에는 `createStateContext` 호출 외의 로직을 추가하지 않는다.

## 관련 문서

- Zustand 사용법은 `src/ui/stores/AGENTS.md`를 참고한다.
