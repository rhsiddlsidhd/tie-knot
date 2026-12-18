<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

---

## 프로젝트 개요

웨딩 관련 상품을 취급하는 이커머스 플랫폼. 모바일 초대장(청첩장·돌잔치), 답례품, 웨딩 소품, 방명록 굿즈, 예식 용품 5개 카테고리의 상품 판매와 결제·주문 관리, 모바일 초대장 제작·미리보기를 제공한다.

## Shared Skills

- `.claude/skills/` is the single source of truth for project skills shared between Claude Code and Codex.
- Create and modify shared skill source files only under `.claude/skills/`.
- Use `migrate-to-codex` to generate Codex-compatible copies under `.agents/skills/`.
- Do not manually modify generated files under `.agents/skills/`.
- After every migration, validate the generated Codex artifacts.

## 하네스: 풀스택 기능 구현 팀

새 엔드포인트·화면·데이터 모델이 함께 필요한 신규 기능과 해당 작업의 재실행·부분 수정·보완에는 [feature-team-orchestrator](.claude/skills/feature-team-orchestrator/SKILL.md)를 사용한다(Claude Code 전용). 단순 버그 수정이나 1~2개 파일 변경에는 사용하지 않는다.

---

## Cross-cutting References (Lazy Loading)

- 서버↔브라우저 경계에서 데이터가 오가는 방식, 캐싱·재검증, 에러 처리 흐름을 정하거나 바꿀 때는 먼저 `docs/architecture/README.md`를 끝까지 읽는다.
- 인증·인가, 세션, Proxy 또는 `page.tsx` 접근 제어를 변경할 때는 먼저 `docs/security/page-access-control.md`를 끝까지 읽는다.
- Vitest·Playwright·MongoDB·jsdom·factory 등 테스트 인프라를 변경할 때는 먼저 `docs/validation/test-infrastructure.md`를 끝까지 읽는다.
- CI workflow나 브랜치 보호·필수 체크를 변경할 때는 먼저 `docs/validation/ci-gates.md`를 끝까지 읽는다.
- ADR을 새로 작성하거나 기존 ADR의 상태·기록을 갱신할 때는 먼저 `docs/decisions/README.md`를 끝까지 읽는다.

---

## Git

### 제목 언어 재정의

- 브랜치명은 글로벌 `~/.codex/docs/GIT.md`의 `{prefix}/{lowercase-kebab-case}` 형식을 그대로 따른다.
- 로컬 커밋 메시지는 글로벌 Git 규칙의 영문 형식을 그대로 따른다.
- PR 제목은 `{prefix}: {한국어 설명}` 또는 `{prefix}({lowercase-kebab-case-scope}): {한국어 설명}` 형식으로 작성한다.
- PR 제목의 prefix와 scope는 글로벌 Git 규칙의 영문 소문자를 사용한다. breaking change는 prefix 또는 scope 뒤에 `!`를 붙인다.
- PR 제목의 설명은 변경 결과가 드러나는 간결한 한국어 서술형으로 작성하고 마침표를 붙이지 않는다.
- PR 제목은 72자를 넘지 않으며, squash merge 결과로 사용해도 의미가 완전해야 한다.
- Issue 제목에는 prefix를 강제하지 않고 작업 목적이 드러나는 자연스러운 한국어를 사용한다.

- 작업 상태와 후속 과제는 GitHub Issues에서 관리한다.
- 작업 중 목적 밖의 과제를 발견하면 현재 브랜치에서 함께 수정하지 않고 별도 Issue로 등록한다.
- 현재 변경이 특정 Issue를 직접 해결하면 PR 본문에 `Closes #번호`를, 관련만 있으면 `Related to #번호`를 남긴다.
