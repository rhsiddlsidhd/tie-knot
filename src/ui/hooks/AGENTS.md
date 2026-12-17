# AGENTS.md — src/ui/hooks/

> Last updated: 2026-08-26

## Critical Convention

- 파일명은 camelCase, `use` 접두사 필수 — 데이터 페칭 훅은 도메인을 PascalCase로 이어붙이고(`useCoupleInfo.ts`), 페칭 외 공유 로직 훅은 목적을 PascalCase로 이어붙인다(`useCountdown.ts`).
- **"use client" 지시어를 파일 최상단에 고정한다 — 예외 없다.** 훅은 정의상 React hook을 호출하므로 client 전용이다. 호출하는 쪽 컴포넌트가 이미 client 경계 안이라서 괜찮겠거니 하고 생략하지 않는다 — 경계 선언이 없으면 이 파일을 (직접이든 다른 client 모듈을 거쳐서든) 참조하게 되는 Server Component에서 빌드 에러가 나고, 그 시점에는 원인이 이 파일이라는 사실이 드러나지 않는다.
