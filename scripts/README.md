# Scripts

Playwright용 애플리케이션은 `node scripts/e2e/server.mjs`로 실행한다.

## 공개 npm 명령

| 목적         | 명령                                                                                                     |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| 애플리케이션 | `dev`, `build`, `start`                                                                                  |
| 정적 검증    | `lint`, `check:test-pairs`, `tsc`, `build`                                                               |
| 테스트 묶음  | `test`, `test:test-pairs`, `test:unit`, `test:integration:client`, `test:integration:server`, `test:e2e` |

제거된 TDD proof, mutation, coverage, `check` 명령은 현재 계약이 아니다.
