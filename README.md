# Tie Knot

웨딩 관련 상품을 취급하는 이커머스 플랫폼. 모바일 초대장(청첩장·돌잔치), 답례품, 웨딩
소품, 방명록 굿즈, 예식 용품 5개 카테고리의 상품 판매와 결제·주문 관리, 모바일 초대장
제작·미리보기를 제공한다.

**배포**: [tie-knot.vercel.app](https://tie-knot.vercel.app/)

### 하이라이트

- **인증 흐름** — Proxy가 토큰을 검사하고 페이지가 현재 사용자 권한을 확인한다.
  관리자 목록 API는 요청마다 별도로 권한을 검사한다. ([인증 흐름](#인증-흐름) 참고)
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

- Node.js 22.x (CI와 동일한 버전대, jsdom 요구 사항에 따라 22.13.0 이상)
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

| Command                                   | 설명                                                 |
| ----------------------------------------- | ---------------------------------------------------- |
| `npm run dev`                             | 개발 서버 실행(Turbopack)                            |
| `npm run build`                           | 프로덕션 빌드                                        |
| `npm run start`                           | 프로덕션 서버 실행                                   |
| `npm run lint`                            | ESLint 검사                                          |
| `npm run lint:barrels`                    | 배럴 파일 검사                                       |
| `npm run lint:component-shape`            | 공용 컴포넌트 계층별 파일·폴더 구조 검사             |
| `npm run lint:app-structure`              | 앱 private 폴더 이름과 Route Handler 위치 검사       |
| `npm run check:test-pairs`                | 소스 옆 짝 테스트 및 고아 검사                       |
| `npm run test:scripts`                    | 검사 스크립트의 회귀 테스트                          |
| `npm run tsc`                             | 타입 검사(`next typegen` 포함)                       |
| `npm run format` / `npm run format:check` | Prettier 포맷 적용 / 검사                            |
| `npm run test:unit`                       | Unit 테스트(Node와 jsdom)                            |
| `npm test`                                | Unit과 Integration 네 project 전체                   |
| `npm run test:integration`                | Integration 테스트(실제 MongoDB, 브라우저 data flow) |
| `npm run test:e2e`                        | E2E 테스트(Playwright)                               |
| `npm run test:contract`                   | 실제 외부 API 응답 형식 검사                         |
| `npm run test:smoke`                      | 배포된 운영 앱 응답 검사                             |
| `npm run bench:admin-products`            | 관리자 상품 목록 정렬 속도 측정(로컬 전용)           |

`npm run lint`는 ESLint만 실행한다. [검사별 실패 진단과 짝 테스트 기준 목록 관리](scripts/README.md), [CI 검사 순서](docs/validation/ci-gates.md)를 참고한다.

## Design Highlights

### 인증 흐름

세션은 `token` httpOnly 쿠키 하나로 관리한다. 페이지와 API의 권한 검사 범위는
[`docs/security/page-access-control.md`](docs/security/page-access-control.md) 참고.

**1. 로그인 발급**

```
Browser
  │  POST 이메일/비밀번호
  ▼
Server Action (loginUser) → loginUserService
  │  getUser(email) + comparePasswords  ──▶  MongoDB
  │  encrypt(JWT, type=REFRESH)
  ▼
Browser  ◀──  Set-Cookie: token (httpOnly)
```

**2. 관리자 주문 목록 접근**

```
Browser
  │  GET /admin/orders  (Cookie: token)
  ▼
Proxy                                   JWT 서명·만료·role 검사
  │  실패(토큰 없음/만료/role 불일치) ──▶  redirect(/login 또는 /)
  ▼  통과
page.tsx                                verifySession("ADMIN") → DB 사용자 조회
  │  실패(세션 없음/role 불일치)     ──▶  redirect(/login 또는 /)
  ▼  통과
Browser                                 AdminOrdersTable 렌더링
  │  GET /api/admin/orders
  ▼
Route Handler                           requireAdmin() → DB 사용자 조회
  ▼  통과
getAdminOrdersPageService  ──▶  주문 목록 응답
```

페이지 렌더링과 목록 조회는 별도 요청이다. 페이지의 `verifySession` 캐시는
목록 API의 `requireAdmin`과 공유되지 않는다.

## AI 활용 — 하네스 엔지니어링

[feature-team-orchestrator](.claude/skills/feature-team-orchestrator/SKILL.md)는 새 엔드포인트·화면·데이터 모델이 함께 필요한 기능을 구현하는 Claude Code 전용 하네스다.

- **Phase 0**에서 리더가 브랜치와 요구사항을 확정한다.
- **Phase 1**에서 API·UI·DB 설계자 팀이 요청·응답 계약, 화면 흐름, 저장 구조를 함께 설계한다.
- **Phase 2+3**에서 백엔드·프론트엔드 구현자와 경계 검증자가 한 팀으로 일한다. 두 구현자는 별도 워크트리에서 작업하고 검증자는 기능 단위로 양쪽 코드를 대조한다.
- **Phase 4**에서 테스트 담당 에이전트가 사용자 시나리오와 회귀 테스트를 실행한다. 리더는 결과를 검토한 뒤 요구사항 충족 여부를 판정한다.
- **Phase 5**에서 모든 요구사항을 충족하면 리더가 PR을 생성한다. 병합은 사람이 맡는다.

## Documentation

[프로젝트 문서](docs/README.md)는 설계 배경과 동작, 운영 지식을 다룬다.

- [아키텍처](docs/architecture/README.md) — 데이터 조회, 캐시 갱신, 오류 전달
- [결정 기록](docs/decisions/README.md) — 아키텍처 결정 기록(ADR)
- [페이지 접근 제어](docs/security/page-access-control.md) — 인증/인가, 접근 제어
- [검증](docs/validation/README.md) — 테스트 인프라, CI 게이트

코딩 컨벤션은 저장소 밖에서 관리한다.
