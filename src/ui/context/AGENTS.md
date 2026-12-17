# AGENTS.md — src/ui/context/

> Last updated: 2026-08-26

## Overview

여러 컴포넌트가 공유하되 특정 도메인/UI 트리에 한정된 상태(예: 상품 필터)는 React Context로 관리한다.

## Critical Convention

- 새 Context 도메인을 추가할 때 `createStateContext.tsx`를 직접 복붙해 새 팩토리를 만들지 않는다 — 기존 팩토리를 import해서 쓴다(제네릭이라 도메인 무관 재사용 가능).
- reducer는 순수 함수로 작성하고 Provider에는 `createStateContext` 호출 외의 로직을 추가하지 않는다. 분기가 있는 reducer는 테스트 후보이며 Provider는 테스트에서 제외한다.

## 관련 문서

- 전역 상태(Zustand)와의 경계: `src/ui/stores/AGENTS.md` — 앱 전체에서 공유하는 상태는 Zustand로 관리한다.
