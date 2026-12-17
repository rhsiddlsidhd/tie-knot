# Deployment Smoke

## Purpose

배포된 운영 앱이 **지금 열리고 DB를 읽는지** 매일 확인한다. 다른 테스트는 배포 전 코드를 검증하므로
운영 환경변수 누락, DB 연결 실패, 배포 장애를 발견하지 못한다.

## Location and Command

- 파일: `test/smoke/<target>.smoke.test.ts`
- 설정: [`vitest.smoke.config.ts`](../../vitest.smoke.config.ts)
- 명령: `npm run test:smoke`
- 정기 실행: [`smoke.yml`](../../.github/workflows/smoke.yml)이 매일 한 번 실행한다.

기본 대상은 운영 주소다. 다른 배포를 확인하려면 `SMOKE_BASE_URL`을 지정한다. `npm test`와 PR 검사에는
포함하지 않는다. 운영 상태가 코드 변경을 막지 않게 하기 위해서다.

## Rules

1. `GET` 요청만 보낸다. 로그인, 주문, 결제, 방명록 작성처럼 운영 데이터를 바꾸는 흐름은 포함하지 않는다.
2. 운영 계정과 비밀값을 사용하지 않는다.
3. 화면 전체를 비교하지 않는다. 응답 상태와 화면을 식별하는 제목만 확인한다.
4. 기능의 세부 동작은 Unit·Integration·E2E가 맡는다. 여기에는 장애를 알리는 대표 요청만 둔다.
5. 재시도로 실패를 숨기지 않는다.

## When It Fails

1. 운영 주소를 직접 열어 장애인지, 제목 같은 화면 문구가 의도적으로 바뀐 것인지 구분한다.
2. 장애면 Vercel 배포와 DB 상태를 확인한다.
3. 문구 변경이면 기대값을 새 문구로 고친다.
