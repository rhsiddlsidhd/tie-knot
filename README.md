# Tie Knot

웨딩 관련 상품을 취급하는 이커머스 플랫폼. 모바일 초대장(청첩장·돌잔치), 답례품, 웨딩
소품, 방명록 굿즈, 예식 용품 5개 카테고리의 상품 판매와 결제·주문 관리, 모바일 초대장
제작·미리보기를 제공한다.

**배포**: [tie-knot.vercel.app](https://tie-knot.vercel.app/)

### 하이라이트

- **인증 흐름** — Proxy(낙관적 검사)→`page.tsx`(재검증)→Service(재확인) 3중 게이트로
  어느 레이어도 상위 통과를 신뢰하지 않는 인가 구조. ([인증 흐름](#인증-흐름) 참고)
- **AI 활용 — 하네스 엔지니어링** — 짝 테스트 검사와 설계→구현→검증→PR을 조율하는 멀티에이전트 하네스. ([AI 활용](#ai-활용--하네스-엔지니어링) 참고)

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack), React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4, Radix UI, shadcn 계열 컴포넌트
- **State**: Zustand(전역), React Context(도메인/트리 한정), SWR(서버 데이터 캐싱)
- **Database**: MongoDB Atlas + Mongoose
- **Auth**: JWT(`jose`) + `bcryptjs`
- **Payment**: PortOne (구 아임포트)
- **External services**: Cloudinary(이미지), Kakao Maps(지도), Daum Postcode(우편번호), Nodemailer
- **Test**: Vitest, Playwright

## Getting Started

### 요구 사항

- Node.js 20 이상
- MongoDB Atlas 접속 정보(팀 내부 공유) 또는 자체 클러스터

### 설치

```bash
npm ci
cp .env.example .env
```

`.env`에 필요한 값은 [`.env.example`](.env.example) 참고 — DB 접속 정보, JWT 시크릿,
Cloudinary/PortOne/Kakao 등 외부 서비스 키가 필요하다.

### 개발 서버 실행

```bash
npm run dev
```

[http://localhost:3000](http://localhost:3000)에서 확인한다.

## Scripts

| Command                           | 설명                                                 |
| --------------------------------- | ---------------------------------------------------- |
| `npm run dev`                     | 개발 서버 실행(Turbopack)                            |
| `npm run build`                   | 프로덕션 빌드                                        |
| `npm run start`                   | 프로덕션 서버 실행                                   |
| `npm run lint`                    | ESLint 검사                                          |
| `npm run check:test-pairs`        | 소스 옆 짝 테스트 및 고아 검사                       |
| `npm run test:test-pairs`         | 짝 검사 스크립트 자체 테스트                         |
| `npm run tsc`                     | 타입 검사(`next typegen` 포함)                       |
| `npm run format` / `format:check` | Prettier 포맷 적용 / 검사                            |
| `npm run test:unit`               | Unit 테스트(Vitest)                                  |
| `npm run test:component`          | jsdom Unit 테스트(Vitest + Testing Library)          |
| `npm run test:integration`        | Integration 테스트(실제 MongoDB, 브라우저 data flow) |
| `npm run test:e2e`                | E2E 테스트(Playwright)                               |
| `npm run test:contract`           | 실제 외부 API 응답 형식 검사                         |
| `npm run test:smoke`              | 배포된 운영 앱 응답 검사                             |
| `npm run bench:admin-products`    | 관리자 상품 목록 정렬 속도 측정(로컬 전용)           |

## Design Highlights

### 인증 흐름

세션은 `token` httpOnly 쿠키 단일 트랙(access/refresh 이중 토큰 없음)으로 관리하며,
보호 라우트 접근은 Proxy(낙관적) → `page.tsx`(`verifySession()`) → Service(재검증)
3중 게이트를 통과한다. 자세한 설계 배경은
[`docs/security/page-access-control.md`](docs/security/page-access-control.md) 참고.

**1. 로그인 발급**

```
Browser
  │  POST 이메일/비밀번호
  ▼
Server Action (loginUserService)
  │  getUser(email) + comparePasswords  ──▶  MongoDB
  │  encrypt(JWT, type=REFRESH)
  ▼
Browser  ◀──  Set-Cookie: token (httpOnly)
```

**2. 보호 라우트 접근 — 3중 게이트**

```
Browser
  │  GET /admin/orders  (Cookie: token)
  ▼
Proxy (middleware)                      decrypt(token) 낙관적 검사
  │  실패(토큰 없음/만료/role 불일치) ──▶  redirect(/login 또는 /)
  ▼  통과
page.tsx: verifySession()               getAuth() 재검증 (cache)
  │  실패(세션 없음/role 불일치)     ──▶  redirect(/login 또는 /)
  ▼  통과
Service: requireAuth() / requireAdmin() 재확인
  ▼
MongoDB 쿼리  ──▶  렌더링된 페이지
```

Proxy 통과를 인가 완료로 취급하지 않는다 — 낙관적 체크일 뿐이라 `page.tsx`가 항상
재검증하고, service 레이어도 page 게이트 존재를 전제하지 않고 다시 확인한다
(`src/proxy.ts`, `src/services/auth.ts`).

## AI 활용 — 하네스 엔지니어링

이 저장소는 Claude Code/Codex 같은 AI 코딩 에이전트를 보조 도구가 아니라 정해진
프로세스를 따르는 팀원으로 편입시키는 자체 하네스를 갖추고 있다.

### 테스트 선행과 짝 검사

신규·기존 동작 모두 테스트를 먼저 작성한다. 예상한 이유로 실패한 출력(red)을 확인한 뒤 구현하고, 관련 테스트가 통과하는지(green) 확인한다. 검토할 때 두 실행 결과를 함께 확인한다.

CI의 lint 작업에서 `npm run check:test-pairs`로 `src/`의 TypeScript 소스와 같은 폴더에 `<대상>.test.ts(x)` 또는 `<대상>.integration.test.ts(x)`가 있는지 검사한다. 소스가 없는 테스트도 보고한다. 이름은 확장자를 제외하고 정확히 일치해야 하며, 기존 `.unit.test`와 `.component.test`는 이름 변경 전까지 짝으로 인정하지 않는다.

화면 특수 파일, shadcn 원본, 선언·타입 전용 파일, 순수 상수는 짝을 요구하지 않는다. `route.ts`와 배럴 `index.ts`는 검사한다. E2E·contract·smoke는 별도 시나리오다.

[`scripts/test-pairs-baseline.json`](scripts/test-pairs-baseline.json)은 마이그레이션 이전 부채만 담는다. 개별 예외를 추가할 수 없으며 목록은 줄어들기만 한다. 새 위반과 이미 해소된 항목 모두 검사에 실패한다. 새 위반을 해결한 뒤 `npm run check:test-pairs -- --update-baseline`으로 해소된 경로를 삭제한다.

### feature-team-orchestrator — 설계 팬아웃 멀티에이전트 하네스

[`.claude/skills/feature-team-orchestrator/`](.claude/skills/feature-team-orchestrator)는
신규 기능 하나를 API/UI/DB 설계 팬아웃(Phase 1) → 백엔드/프론트 구현 + 경계면 실시간
검증(Phase 2-3) → 통합 테스트(Phase 4) → PR(Phase 5)까지 끌고 가는 skill이다. 설계자
3명(api-designer/ui-designer/db-migrator)의 출력 — API 응답 shape, UI 상태, DB
필드명 — 이 서로 맞물려야 하는 Phase 1만 에이전트 팀으로 묶고, 구현 단계는 동시
쓰기로 인한 git 레이스를 피하려 워크트리로 격리한다.

## Documentation

프로젝트 코딩 규칙과 아키텍처 결정 기록은 다음 문서에서 확인한다.

- [`docs/architecture/`](docs/architecture/README.md) — 데이터 접근 경로, 에러 처리 흐름
- [`docs/conventions/`](docs/conventions/README.md) — 네이밍, import 규칙
- [`docs/decisions/`](docs/decisions/README.md) — 아키텍처 결정 기록(ADR)
- [`docs/security/`](docs/security/README.md) — 인증/인가, 접근 제어
- [`docs/validation/`](docs/validation/README.md) — 테스트 인프라, CI 게이트

작업에 적용되는 코딩 지침은 해당 `AGENTS.md`를 우선 확인한다.
