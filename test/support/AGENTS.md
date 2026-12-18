# AGENTS.md — test/support/

> Last updated: 2026-12-18

## Overview

테스트에서 공유하는 DB 헬퍼와 팩토리, 실행 환경 설정을 관리한다.

- `index.ts`는 `db.ts`와 `factories/`만 재수출한다. 테스트에서 `db.ts`의 `clearCollections`를 직접 호출한다.
- `setup/mongo-server.ts`는 Vitest의 `globalSetup`에서 MongoDB replica set을 시작하고 종료한다.
- `vitest.config.ts`는 대상 폴더와 파일명으로 project를 선택한다. 각 project의 `setupFiles`에서 `setup/block-network.ts`가 `setup/network-guard.ts`로 외부 연결을 차단하고, jsdom project는 `setup/jsdom-polyfill.ts`로 브라우저 API를 보완한다.
- `integration-db`는 가드 옆의 회귀 테스트 `setup/network-guard.integration.test.ts`를 경로로 직접 수집한다.

## Critical Convention

- **`setup/` 파일은 `vitest.config.ts`와 `setup/` 내부에서만 참조하고 배럴(`index.ts`)에 넣지 않는다** — `jsdom-polyfill.ts`는 import되는 즉시 전역(`Element.prototype`, `globalThis.ResizeObserver` 등)을 변조하므로, 배럴에 실리면 `@test/support`를 import하는 것만으로 node 환경 테스트까지 이 부수효과를 받는다.
- **jsdom 폴리필은 `jsdom-polyfill.ts`의 `if (typeof window !== "undefined")` 가드 안에 추가한다** — Node 환경에는 `Element` 등 브라우저 전역이 없다.
- **팩토리는 순수 객체만 리턴하고 DB에 쓰지 않는다** — `Model.create()` 호출은 테스트가 직접 한다. 팩토리가 DB까지 건드리면 어떤 문서가 언제 저장됐는지가 테스트 본문에서 안 보인다.
- **팩토리 함수명은 `build{도메인}Input`으로 통일한다** — 리턴값이 저장된 문서가 아니라 `create()`에 넘길 입력 객체임을 이름이 말하게 한다.

## References

즉시 로드(`@import`) 아님 — 트리거 열 키워드에 해당하는 작업일 때만 해당 문서를 읽는다.

| 문서        | 위치          | 트리거              | 요약                          |
| ----------- | ------------- | ------------------- | ----------------------------- |
| `AGENTS.md` | `src/models/` | 팩토리 추가/수정 시 | 팩토리가 대응하는 스키마 정의 |
