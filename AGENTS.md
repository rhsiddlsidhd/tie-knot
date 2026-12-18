<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

## 작업 지침

- 공유 스킬은 `.claude/skills/`에서만 편집하고 Codex 호환본은 `migrate-to-codex`로 생성한다.
- Claude Code에서는 [feature-team-orchestrator](.claude/skills/feature-team-orchestrator/SKILL.md)의 적용 조건에 해당하면 반드시 이 스킬을 사용한다.
- 서버와 브라우저 간 데이터 흐름, 캐시·재검증, 오류 처리, 인증·인가, 세션 또는 Proxy를 설계하거나 변경하기 전에 [아키텍처](docs/architecture/README.md)를 끝까지 읽는다.

## PR과 Issue

- PR 제목은 글로벌 형식을 따르되 변경 결과를 한국어로 서술한다.
- Issue 제목은 접두어 없이 작업 목적이 드러나는 자연스러운 한국어로 쓸 수 있다.
- 작업 상태와 후속 과제는 GitHub Issues에서 관리한다. 작업 범위 밖의 과제는 현재 브랜치에서 수정하지 않고 별도 Issue로 등록한다.
